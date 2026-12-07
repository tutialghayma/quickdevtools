// Schema validation tests. Oracle: Python jsonschema 4.26.0 on the same data (schema-oracle.json, 189 cases: 21 hand-written documents and 168 random mutations).
// Needs vendor/schemas/*.js, built by build-schemas.mjs (npm test runs it first).
const test = require('node:test'), assert = require('node:assert');
require('./vendor/yaml-tool.js'); require('./vendor/schemas/github-actions.js'); require('./vendor/schemas/compose.js');
const YT = globalThis.YT, S = globalThis.YTSchemas;
const oracle = require('./schema-oracle.json');

test('compiled validators agree with python jsonschema on all 189 cases', () => {
  const diff = [];
  oracle.forEach((o, i) => { const v = S[o.mode]; const ok = v(o.data); if (ok !== o.py_valid) diff.push(i + ':' + o.mode); });
  assert.deepStrictEqual(diff, []);
  assert.ok(oracle.filter(o => o.py_valid).length >= 20 && oracle.filter(o => !o.py_valid).length >= 100);
});

test('schemaCheck on YAML text agrees with the oracle for the hand-written documents', () => {
  let n = 0;
  for (const o of oracle) {
    if (!o.text) continue;
    const r = YT.schemaCheck(o.text, S[o.mode]); n++;
    assert.strictEqual(r.ok, o.py_valid, o.mode + ' ' + JSON.stringify(o.text));
    if (!r.ok) r.errors.forEach(e => assert.ok(e.line >= 1, 'has a line number: ' + JSON.stringify(e)));
  }
  assert.strictEqual(n, 21);
});

test('error positions point at the offending line', () => {
  const gh = 'on: push\nunknown_key: 1\njobs:\n  a:\n    runs-on: ubuntu-latest\n    timeout-minutes: abc\n    steps:\n      - run: echo\n';
  const r = YT.schemaCheck(gh, S['github-actions']);
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.some(e => e.line === 2 && /unknown property "unknown_key"/.test(e.message)), JSON.stringify(r.errors));
  assert.ok(r.errors.some(e => e.line === 6 && /timeout-minutes/.test(e.message)), JSON.stringify(r.errors));
  const c = YT.schemaCheck('services:\n  web:\n    image: nginx\n    bogus_option: true\n', S.compose);
  assert.ok(c.errors.some(e => e.line === 4 && /bogus_option/.test(e.message)), JSON.stringify(c.errors));
});

test('schemaCheck refuses to run on invalid syntax and reports it', () => {
  assert.match(YT.schemaCheck('a: [1', S.compose).error, /syntax/);
});

test('generated validators contain no eval or new Function (strict CSP)', () => {
  const fs = require('fs');
  for (const m of ['github-actions', 'compose']) assert.ok(!/new Function|\beval\(/.test(fs.readFileSync('vendor/schemas/' + m + '.js', 'utf8')), m);
});
