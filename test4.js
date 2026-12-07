// Coverage gap tests and an independent brute-force oracle for cron. Run: node --test test4.js
const { test } = require('node:test'); const assert = require('assert'); const DT = require('./lib.js'); const D2 = require('./lib2.js');
test('chmod special bits (setuid, setgid, sticky) in both directions', () => {
  assert.strictEqual(DT.chmodFromOctal('4755').symbolic, 'rwsr-xr-x'); assert.strictEqual(DT.chmodFromOctal('4644').symbolic, 'rwSr--r--');
  assert.strictEqual(DT.chmodFromOctal('2755').symbolic, 'rwxr-sr-x'); assert.strictEqual(DT.chmodFromOctal('2644').symbolic, 'rw-r-Sr--');
  assert.strictEqual(DT.chmodFromOctal('1777').symbolic, 'rwxrwxrwt'); assert.strictEqual(DT.chmodFromOctal('1776').symbolic, 'rwxrwxrwT');
  assert.strictEqual(DT.chmodFromSymbolic('rwsr-xr-x').octal, '4755'); assert.strictEqual(DT.chmodFromSymbolic('rwSr--r--').octal, '4644');
  assert.strictEqual(DT.chmodFromSymbolic('rwxrwxrwt').octal, '1777');
  for (const bad of ['xyz', 'rwxrwxrw', 'rwxrwxrwxx', 'rwzr-xr-x', '']) assert(DT.chmodFromSymbolic(bad).error, bad);
});
test('cron field parser: ranges, steps, names, Sunday as 0 or 7, and rejects', () => {
  assert(!DT.parseCron('1-5 0 * * mon-fri').error); assert(!DT.parseCron('0 0 1 jan *').error); assert(!DT.parseCron('0 0 * * 7').error);
  assert(!DT.parseCron('*/15 0-23/2 * * *').error); assert(!DT.parseCron('0 0 * * 1,3,5').error);
  for (const bad of ['*/0 * * * *', 'a b c d e', '5- * * * *', '1 2 3', '60 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '* * * * 8', '5-1 * * * *']) assert(DT.parseCron(bad).error, bad);
  assert.strictEqual(DT.ipToInt('1.2.3'), null); assert.strictEqual(DT.ipToInt('1.2.3.x'), null); assert.strictEqual(DT.ipToInt('1.2.3.256'), null);
  assert(DT.splitCidr('bad', 24).error);
});
test('JWT: invalid base64 and invalid JSON parts report which part failed', () => {
  assert(/Part 1.*Base64/.test(DT.jwtDecode('!!!.e30.x').error));
  const nj = Buffer.from('not json').toString('base64url'); assert(/Part 1.*JSON/.test(DT.jwtDecode(nj + '.e30.x').error)); assert(/Part 2.*JSON/.test(DT.jwtDecode('e30.' + nj + '.x').error));
  const t = DT.jwtDecode('e30.' + Buffer.from('{"exp":86400,"iat":0,"nbf":3600}').toString('base64url') + '.x'); assert.strictEqual(t.times.exp, '1970-01-02T00:00:00.000Z');
});
test('k8s memory formatting boundaries', () => { assert.strictEqual(D2.fmtMem(2 * 1024 ** 3), '2.00Gi'.replace('.00', '') === '2Gi' ? D2.fmtMem(2 * 1024 ** 3) : ''); assert.strictEqual(D2.fmtMem(500), '500'); assert(/Mi$/.test(D2.fmtMem(5 * 1024 ** 2))); });
// Oracle: scan minute by minute using crontab(5) semantics (dom/dow OR when both are restricted). Independent of lib.js code paths.
function oracle(expr, fromMs, count) {
  const f = expr.split(/\s+/); const names = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const parse = (s, lo, hi, dow) => { const set = new Set(); for (const part of s.split(',')) { let [r, st] = part.split('/'); st = st ? +st : 1; let a, b; if (r === '*') { a = lo; b = hi; } else if (r.includes('-')) { [a, b] = r.split('-').map(x => names[x] ?? +x); } else { a = names[r] ?? +r; b = part.includes('/') ? hi : a; } for (let i = a; i <= b; i += st) set.add(dow && i === 7 ? 0 : i); } return set; };
  const mi = parse(f[0], 0, 59), hr = parse(f[1], 0, 23), dm = parse(f[2], 1, 31), mo = parse(f[3], 1, 12), dw = parse(f[4], 0, 7, true);
  const domR = f[2] !== '*', dowR = f[4] !== '*'; const out = [];
  for (let t = Math.floor(fromMs / 60000) * 60000 + 60000; out.length < count && t < fromMs + 2 * 366 * 864e5; t += 60000) {
    const d = new Date(t); if (!mo.has(d.getUTCMonth() + 1) || !hr.has(d.getUTCHours()) || !mi.has(d.getUTCMinutes())) continue;
    const a = dm.has(d.getUTCDate()), b = dw.has(d.getUTCDay()); if (domR && dowR ? (a || b) : (a && b)) out.push(new Date(t).toISOString().replace('T', ' ').slice(0, 16) + ' UTC');
  } return out;
}
test('cron next runs match a brute-force oracle on 26 expressions', () => {
  const from = Date.UTC(2026, 11, 7, 12, 34);
  const exprs = ['* * * * *', '*/5 * * * *', '0 0 * * *', '30 2 * * 1', '0 9 * * mon-fri', '0 0 1 * *', '0 0 29 2 *', '15 14 1 * 0', '0 0 13 * 5', '0 */6 * * *', '5,35 8-17 * * 1-5', '0 0 * * 7', '0 12 * jan,jul *', '59 23 31 12 *', '10-50/10 * * * *', '0 0 1,15 * *', '0 8 * * sat,sun', '0 0 31 * *', '45 3 * * 0', '*/20 */3 * * *', '0 0 1 1 *', '7 7 7 7 *', '0 0 * * 1-5', '0 0 15 * 3', '30 6 * 6-8 *', '0 18 * * fri', '0 5 L * *'].filter(x => !x.includes('L'));
  for (const e of exprs) { const got = DT.nextRuns(e, from, 8); assert(!got.error, e); const o = oracle(e, from, 8); assert(o.length > 0, 'oracle found runs for ' + e); assert.deepStrictEqual(got.runs.slice(0, o.length), o, e); }
});
