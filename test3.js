// Independent cross-checks and property tests. Run: node --test test3.js
const { test } = require('node:test'); const assert = require('assert'); const cp = require('child_process');
const DT = require('./lib.js'); const D2 = require('./lib2.js');
let seed = 12345; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
let hasPy = true; try { cp.execSync('python3 -c "import ipaddress"', { stdio: 'ignore' }); } catch (e) { hasPy = false; }

test('CIDR matches python ipaddress on 300 random networks', { skip: !hasPy }, () => {
  const cases = []; for (let i = 0; i < 300; i++) cases.push([rnd(256) + '.' + rnd(256) + '.' + rnd(256) + '.' + rnd(256), rnd(33)]);
  const py = JSON.parse(cp.execSync('python3 -c "import sys,json,ipaddress as I;r=[]\nfor ip,p in json.load(sys.stdin):\n n=I.ip_network(ip+\'/\'+str(p),strict=False)\n h=n.num_addresses if n.prefixlen>=31 else n.num_addresses-2\n r.append([str(n.network_address),str(n.broadcast_address),str(n.netmask),str(n.hostmask),h,n.num_addresses])\nprint(json.dumps(r))"', { input: JSON.stringify(cases) }).toString());
  cases.forEach(([ip, p], i) => { const c = DT.cidr(ip + '/' + p); assert.deepStrictEqual([c.network, c.broadcast, c.netmask, c.wildcard, c.hosts, c.total], py[i], ip + '/' + p); });
});
test('splitCidr children are contained, aligned, non-overlapping', () => {
  for (let i = 0; i < 100; i++) { const p = 8 + rnd(20), np = p + rnd(Math.min(6, 32 - p) + 1); const r = DT.splitCidr('10.' + rnd(256) + '.0.0/' + p, np, 64);
    assert.strictEqual(r.count, Math.pow(2, np - p)); const sz = Math.pow(2, 32 - np); let prev = -1;
    for (const s of r.subnets) { const [ip, pr] = s.split('/'); const n = DT.ipToInt(ip); assert.strictEqual(Number(pr), np); assert.strictEqual(n % sz, 0); assert(n > prev); prev = n; } }
});
test('chmod octal <-> symbolic round trip for all 4096 modes', () => {
  for (let m = 0; m < 4096; m++) { const o = m.toString(8).padStart(4, '0'); const r = DT.chmodFromOctal(o); assert(!r.error, o); const back = DT.chmodFromSymbolic(r.symbolic); assert(!back.error, o + ' ' + r.symbolic); assert.strictEqual(parseInt(back.octal, 8), m, o + ' ' + r.symbolic); }
});
test('base64 and URL encoding round trip on random unicode', () => {
  for (let i = 0; i < 200; i++) { let s = ''; for (let j = 0; j < rnd(40); j++) s += String.fromCodePoint([0x41 + rnd(26), 0x627 + rnd(40), 0x1F600 + rnd(40), 0x20 + rnd(90)][rnd(4)]);
    assert.strictEqual(DT.b64decode(DT.b64encode(s)).text, s); assert.strictEqual(DT.urlDecode(DT.urlEncode(s)).text, s); }
});
test('no function throws on hostile or random input', () => {
  const junk = ['', ' ', 'a'.repeat(5000), '\0', '{{{{', '<script>alert(1)</script>', '999.999.999.999/99', '-1', '1e309', '../../etc/passwd', '%', '\ud800', '((((((((((((((((a', '*'.repeat(100), '0 0 31 2 *', '99 99 99 99 99'];
  for (let i = 0; i < 100; i++) { let s = ''; for (let j = 0; j < rnd(60); j++) s += String.fromCharCode(rnd(512)); junk.push(s); }
  const fns = [DT.cidr, (x) => DT.splitCidr(x, 28), DT.b64decode, DT.b64encode, DT.urlDecode, DT.jwtDecode, DT.chmodFromOctal, DT.chmodFromSymbolic, DT.parseCron, D2.umask, D2.umaskForDirMode, D2.parseCpu, D2.parseMem, (x) => D2.chmodApply('644', x), (x) => D2.regexTest(x, 'g', 'abc')];
  for (const f of fns) for (const j of junk) { assert.doesNotThrow(() => f(j), String(f).slice(0, 40) + ' <- ' + JSON.stringify(j).slice(0, 30)); }
});
test('JWT decoding never verifies, and handles malformed tokens', () => {
  assert(DT.jwtDecode('a.b').error); assert(DT.jwtDecode('').error);
  const tok = 'eyJhbGciOiJub25lIn0.' + Buffer.from('{"sub":"1","exp":1}').toString('base64url') + '.'; const r = DT.jwtDecode(tok); assert(!r.error); assert.strictEqual(r.payload.sub, '1');
});
