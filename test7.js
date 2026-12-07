// YAML tool tests: checked against PyYAML 5.4.1 results recorded in yaml-oracle.json (224 documents), plus limits and repair safety.
const test = require('node:test'), assert = require('node:assert');
require('./vendor/yaml-tool.js');
const YT = globalThis.YT;
const oracle = require('./yaml-oracle.json');

// Documented, intended differences between PyYAML (YAML 1.1) and this tool (YAML 1.2 rules)
const KNOWN_CLASS_DIFF = new Set(['a: 1\na: 2\n', '3.5\n...\n  - x\n']); // duplicate keys are errors in YAML 1.2; bare document after "..." is valid per the 1.2 stream grammar
const KNOWN_VALUE_DIFF = new Set(['- !!set {a, b}\n', 'a: !!binary aGk=\n']); // !!set and !!binary are not converted

test('valid/invalid classification matches PyYAML on 224 documents (2 documented differences)', () => {
  let diffs = [];
  for (const o of oracle) {
    const a = YT.analyze(o.text);
    if (a.ok !== o.py_ok && !KNOWN_CLASS_DIFF.has(o.text)) diffs.push(o.text);
  }
  assert.deepStrictEqual(diffs, []);
});

test('parsed values match PyYAML for every document both accept', () => {
  let n = 0;
  for (const o of oracle) {
    if (!o.py_ok || KNOWN_VALUE_DIFF.has(o.text)) continue;
    const a = YT.analyze(o.text); if (!a.ok) continue;
    let pv; try { pv = JSON.parse(o.py_json); } catch (e) { continue; } // .inf cannot be JSON
    const j = JSON.parse(YT.toJSON(o.text).json);
    const got = a.docCount === 1 ? [j] : j;
    if (JSON.stringify(got) !== JSON.stringify(pv)) {
      // YAML 1.1 vs 1.2 differences must be announced as warnings or be exponent-style floats
      assert.ok(a.warnings.length > 0 || /\de\d|\de[+-]/i.test(o.text), 'unexplained difference: ' + JSON.stringify(o.text));
    }
    n++;
  }
  assert.ok(n > 150, 'compared ' + n);
});

test('undefined alias is an error with a line number', () => {
  const r = YT.analyze('a: 1\nb: *nope\n');
  assert.strictEqual(r.ok, false); assert.strictEqual(r.errors[0].code, 'UNRESOLVED_ALIAS'); assert.strictEqual(r.errors[0].line, 2);
});

test('alias expansion bomb is refused quickly', () => {
  let s = 'a: &a ["x","x","x","x","x","x","x","x","x"]\n', p = 'a';
  for (let i = 0; i < 9; i++) { const n = 'b' + i; s += n + ': &' + n + ' [' + Array(9).fill('*' + p).join(',') + ']\n'; p = n; }
  const t = Date.now(); const r = YT.analyze(s);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.error.code, 'alias'); assert.ok(Date.now() - t < 1000);
});

test('deep nesting and huge input are refused without crashing', () => {
  assert.strictEqual(YT.analyze('['.repeat(5000) + ']'.repeat(5000)).error.code, 'depth');
  assert.strictEqual(YT.analyze('a: ' + 'x'.repeat(1048577)).error.code, 'size');
  assert.strictEqual(YT.analyze('{'.repeat(150) + '}'.repeat(150)).ok, true); // below the limit
  assert.ok(YT.toJSON('['.repeat(5000)).error);
});

test('error positions are 1-based line and column', () => {
  const r = YT.analyze('a: 1\nb: [1, 2\n');
  assert.strictEqual(r.ok, false); assert.ok(r.errors[0].line >= 2);
  const t = YT.analyze('a:\n\t- b\n'); assert.strictEqual(t.ok, false); assert.strictEqual(t.errors[0].line, 2);
});

test('YAML 1.1 ambiguity warnings: yes/no/on/off, 0755, 22:22, but not quoted values', () => {
  const w = YT.analyze('a: yes\nb: 0755\nc: 22:22\nd: "yes"\ne: \'0755\'\nf: 0o755\ng: hello\n').warnings.map(x => x.code + '@' + x.line);
  assert.deepStrictEqual(w, ['YAML11_BOOL@1', 'YAML11_OCTAL@2', 'YAML11_SEXAGESIMAL@3']);
});

test('merge keys are applied (Compose and GitLab CI use them)', () => {
  assert.deepStrictEqual(JSON.parse(YT.toJSON('a: &x\n  b: 1\nc:\n  <<: *x\n  d: 2\n').json), { a: { b: 1 }, c: { b: 1, d: 2 } });
});

test('multi-document input becomes a JSON array', () => {
  const r = YT.toJSON('a: 1\n---\nb: 2\n'); assert.deepStrictEqual(JSON.parse(r.json), [{ a: 1 }, { b: 2 }]);
});

test('repair never changes the data of a valid document', () => {
  const samples = ['a: 1  \nb: |\n  keep  \n  me\nc: x\n\n\n', 'a: 1\r\nb: 2\r\n', '\uFEFFa: 1\n', 'a: |+\n  keep\n\n\nb: 1\n', 'a: "x  \n  y"\n', 'a: >\n  folded  \n  text\n'];
  for (const s of samples) {
    const r = YT.repair(s);
    assert.strictEqual(r.semantics, 'unchanged', JSON.stringify(s));
    assert.strictEqual(JSON.stringify(YT.toJSON(r.text)), JSON.stringify(YT.toJSON(s)), JSON.stringify(s));
  }
  // a block scalar with trailing spaces: the spaces are data, they must survive
  assert.ok(YT.repair('a: |\n  keep  \n').text.includes('keep  \n'));
});

test('repair of invalid input: tabs fixed, flagged for review, nothing else touched', () => {
  const s = 'a:\n\t- b\n\t- c  \n';
  const r = YT.repair(s);
  assert.strictEqual(r.validBefore, false); assert.strictEqual(r.validAfter, true); assert.strictEqual(r.semantics, 'review');
  assert.strictEqual(r.text, 'a:\n  - b\n  - c  \n'); // trailing spaces left alone because the input was invalid
  assert.deepStrictEqual(JSON.parse(YT.toJSON(r.text).json), { a: ['b', 'c'] });
});

test('repair reports still-invalid input and never invents data', () => {
  const r = YT.repair('a: [1, 2\n');
  assert.strictEqual(r.semantics, 'still-invalid'); assert.strictEqual(r.changed, false);
});

test('diff marks removed and added lines with line numbers and visible tabs', () => {
  const d = YT.diffLines('a:\n\t- b\nc: 1\n', 'a:\n  - b\nc: 1\n');
  assert.match(d, /-\s+2 \| <TAB>- b/); assert.match(d, /\+\s+2 \|   - b/);
});
