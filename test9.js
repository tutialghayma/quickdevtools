// Kubernetes schema validators vs Python jsonschema 4.26 (Draft 7, no format checks) on k8s-oracle.json (hand-written objects + seeded random mutations).
// Regenerate with: python3 gen-k8s-oracle.py (needs the pinned schema files; see schemas/k8s-sources.json). Needs vendor/schemas/k8s-*.js (npm test builds them).
const test = require('node:test'), assert = require('node:assert');
for (const k of ['configmap', 'service', 'ingress', 'deployment', 'pod']) require('./vendor/schemas/k8s-' + k + '.js');
const S = globalThis.YTSchemas, oracle = require('./k8s-oracle.json');
test('k8s validators agree with python jsonschema on validity for every case', () => {
  const diff = [];
  oracle.forEach((o, i) => { if (S['k8s-' + o.kind.toLowerCase()](o.data) !== o.py_valid) diff.push(i + ':' + o.kind); });
  assert.deepStrictEqual(diff, []);
  assert.ok(oracle.length >= 300 && oracle.filter(o => o.py_valid).length >= 50 && oracle.filter(o => !o.py_valid).length >= 100);
});
test('k8s validators report the same top-level (path, keyword) error sets as python jsonschema (errors inside oneOf/anyOf branches excluded, python reports them as context)', () => {
  const diff = [];
  oracle.forEach((o, i) => { const v = S['k8s-' + o.kind.toLowerCase()]; v(o.data); const js = [...new Set((v.errors || []).filter(e => !/\/(oneOf|anyOf)\/\d/.test(e.schemaPath)).map(e => e.instancePath + '|' + e.keyword))].sort(), py = [...new Set(o.py_errors.map(e => e[0] + '|' + e[1]))].sort(); if (JSON.stringify(js) !== JSON.stringify(py)) diff.push({ i, kind: o.kind, js, py }); });
  assert.deepStrictEqual(diff.slice(0, 5), []);
});
test('k8s validators contain no eval or new Function', () => {
  const fs = require('fs'); for (const k of ['configmap', 'service', 'ingress', 'deployment', 'pod']) assert.ok(!/new Function|\beval\(/.test(fs.readFileSync('vendor/schemas/k8s-' + k + '.js', 'utf8')), k);
});
