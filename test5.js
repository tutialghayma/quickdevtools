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

test('JWT: odd claim values never throw', () => {
  const L = require('./lib.js');
  const mk = (p) => 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify(p)).toString('base64url') + '.sig';
  assert.deepStrictEqual(L.jwtDecode(mk({ exp: 1e20 })).times, {});
  assert.deepStrictEqual(L.jwtDecode(mk({ iat: 8.64e12 + 1 })).times, {});
  assert.deepStrictEqual(L.jwtDecode(mk(null)).times, {});
  assert.deepStrictEqual(L.jwtDecode(mk([1, 2])).times, {});
  assert.strictEqual(L.jwtDecode(mk({ exp: 1500000000 })).times.exp, '2017-07-14T02:40:00.000Z');
});

test('JWT decoding matches PyJWT (40 recorded tokens: unicode, escapes, HS256/384/512, missing exp)', () => {
  const L = require('./lib.js');
  for (const [tok, header, payload] of require('./jwt-oracle.json')) {
    const o = L.jwtDecode(tok);
    assert.deepStrictEqual(o.header, header);
    assert.deepStrictEqual(o.payload, payload);
    for (const k of ['exp', 'iat', 'nbf']) if (typeof payload[k] === 'number') assert.strictEqual(o.times[k], new Date(payload[k] * 1000).toISOString());
  }
});

test('regexTest matches String.prototype.matchAll (the language reference) on empty matches and unicode', () => {
  const cases = [['', 'gu', '😀a😀'], ['', 'g', '😀a'], ['x*', 'gu', 'a😀x'], ['\\b', 'g', 'ab cd'], ['^', 'gm', 'a\nb\n'], ['.', 'gsu', 'a\n😀'], ['(a)|(b)', 'g', 'ab'], ['(?<y>\\d{4})-(?<m>\\d\\d)', 'g', '2026-12 2027-01'], ['\\p{L}+', 'gu', 'héllo wörld 日本']];
  for (const [p, f, t] of cases) {
    const got = D.regexTest(p, f, t, 1000).matches.map((m) => [m.index, m.match]);
    const ref = [...t.matchAll(new RegExp(p, f))].map((m) => [m.index, m[0]]);
    assert.deepStrictEqual(got, ref, JSON.stringify([p, f, t]));
  }
  assert.strictEqual(D.regexTest('a', 'y', 'aab').count, 1); // sticky without g stops after the first match
  assert.ok(D.regexTest('(', '', 'x').error);
  assert.ok(D.regexTest('a', 'gg', 'x').error);
});

test('Kubernetes node fit', () => {
  const base = { cpuReq: '500m', memReq: '512Mi', replicas: 10, nodeCpu: '4', nodeMem: '16Gi' };
  let r = D.k8sResources(base);
  assert.strictEqual(r.node.perNode, 8); assert.strictEqual(r.node.limitedBy, 'CPU'); assert.strictEqual(r.node.nodesNeeded, 2);
  r = D.k8sResources({ ...base, reservedCpu: '500m', reservedMem: '1Gi' });
  assert.strictEqual(r.node.perNode, 7); // 3500m / 500m
  r = D.k8sResources({ ...base, cpuReq: '0', memReq: '0', replicas: 300 });
  assert.strictEqual(r.node.perNode, 110); assert.strictEqual(r.node.limitedBy, 'max pods'); assert.strictEqual(r.node.nodesNeeded, 3);
  r = D.k8sResources({ ...base, cpuReq: '8' });
  assert.strictEqual(r.node.fits, false);
  assert.ok(D.k8sResources({ ...base, maxPods: '0' }).error);
});
