// Accuracy tests: chmod against recorded GNU chmod output, Kubernetes quantity parsing.
const test = require('node:test');
const assert = require('node:assert');
const D = require('./lib2.js');
const cases = require('./chmod-oracle.json'); // [startMode, expression, resultFromRealGnuChmodOrNull]
const strip = (s) => String(s).replace(/^0+(?=.)/, '');

test('chmodApply matches GNU chmod on 400 recorded cases (incl. special bits, copy syntax, rejects)', () => {
  for (const [start, expr, real] of cases) {
    const r = D.chmodApply(start, expr);
    if (real === null) assert.ok(r.error, 'should reject ' + expr);
    else assert.strictEqual(strip(r.octal), strip(real), start + ' ' + expr);
  }
});

test('Kubernetes CPU quantities', () => {
  const ok = { '1': 1000, '0.5': 500, '.5': 500, '1.': 1000, '500m': 500, '0': 0, '2e3': 2000000, '1k': 1000000, '100n': 1, '1500u': 2, '1.0005': 1001 };
  for (const [q, milli] of Object.entries(ok)) assert.strictEqual(D.parseCpu(q).milli, milli, q);
  for (const q of ['-1', '1Mi', 'abc', '', '1x']) assert.ok(D.parseCpu(q).error, q);
});

test('Kubernetes memory quantities', () => {
  const ok = { '1Ki': 1024, '1Gi': 1073741824, '1.5Gi': 1610612736, '129M': 129000000, '129e6': 129000000, '0.5': 1, '0': 0 };
  for (const [q, b] of Object.entries(ok)) assert.strictEqual(D.parseMem(q).bytes, b, q);
  assert.ok(D.parseMem('500m').warning);
  for (const q of ['-1', 'abc', '1x']) assert.ok(D.parseMem(q).error, q);
});

test('systemd timer: warns for intervals that do not divide an hour and for day 29-31', () => {
  const base = { name: 'x', command: '/bin/true' };
  assert.ok(D.timerSpec({ ...base, kind: 'everyMinutes', n: 7 }).warnings.length === 1);
  assert.deepStrictEqual(D.timerSpec({ ...base, kind: 'everyMinutes', n: 15 }).warnings, []);
  assert.ok(D.timerSpec({ ...base, kind: 'monthly', day: 31, time: '01:00' }).warnings.length === 1);
});
