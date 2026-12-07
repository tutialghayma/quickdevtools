// QuickDevTools YAML tool core. Bundled with esbuild into vendor/yaml-tool.js (see build-yaml.mjs).
// Parsing is done by the "yaml" package (YAML 1.2 core schema). This file adds limits, warnings,
// a verified repair proposal and a line diff. It never changes data on its own.
import YAML from 'yaml';

export const LIMITS = { maxBytes: 1048576, maxAlias: 100, maxDepth: 200, maxDocs: 100 };

function lim(message, code) { return { ok: false, error: { kind: 'limit', code, message }, errors: [], warnings: [], docCount: 0 }; }

function bracketDepth(text) {
  let d = 0, max = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 91 || c === 123) { if (++d > max) max = d; } else if (c === 93 || c === 125) { if (d > 0) d--; }
  }
  return max;
}

function checkLimits(text) {
  if (typeof text !== 'string') return lim('Input must be text.', 'type');
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > LIMITS.maxBytes) return lim('Input is ' + bytes + ' bytes. The limit is ' + LIMITS.maxBytes + ' bytes (1 MiB).', 'size');
  if (bracketDepth(text) > LIMITS.maxDepth) return lim('Nesting is deeper than ' + LIMITS.maxDepth + ' levels of [ ] or { }. Refused to avoid freezing the page.', 'depth');
  return null;
}

const Y11_BOOL = /^(y|Y|yes|Yes|YES|n|N|no|No|NO|on|On|ON|off|Off|OFF)$/;
const Y11_OCTAL = /^[-+]?0[0-7]+$/;
const Y11_SEXA = /^[-+]?[0-9][0-9_]*(:[0-5]?[0-9])+(\.[0-9_]*)?$/;

function parseAll(text) {
  const lc = new YAML.LineCounter();
  const docs = YAML.parseAllDocuments(text, { lineCounter: lc, maxAliasCount: LIMITS.maxAlias, uniqueKeys: true, prettyErrors: false, merge: true });
  return { docs: Array.isArray(docs) ? docs : [docs], lc };
}

function pos(lc, offset) { const p = lc.linePos(offset); return { line: p.line, col: p.col }; }

export function analyze(text) {
  const l = checkLimits(text);
  if (l) return l;
  let parsed;
  try { parsed = parseAll(text); } catch (e) {
    if (e instanceof RangeError) return lim('Nesting is too deep to parse safely.', 'depth');
    return { ok: false, error: { kind: 'internal', code: 'internal', message: String(e && e.message || e) }, errors: [], warnings: [], docCount: 0 };
  }
  const { docs, lc } = parsed;
  if (docs.length > LIMITS.maxDocs) return lim('More than ' + LIMITS.maxDocs + ' documents in one input.', 'docs');
  const errors = [], warnings = []; let limitHit = null;
  docs.forEach((d, di) => {
    d.errors.forEach(e => {
      const p = e.pos ? pos(lc, e.pos[0]) : { line: 0, col: 0 };
      errors.push({ line: p.line, col: p.col, code: e.code, message: e.message.split('\n')[0], doc: di + 1 });
    });
    d.warnings.forEach(w => {
      const p = w.pos ? pos(lc, w.pos[0]) : { line: 0, col: 0 };
      warnings.push({ line: p.line, col: p.col, code: w.code, message: w.message.split('\n')[0], doc: di + 1 });
    });
    if (d.errors.length) return;
    try {
      YAML.visit(d, {
        Alias(key, n) {
          if (n.resolve(d) === undefined && n.range) { const p = pos(lc, n.range[0]); errors.push({ line: p.line, col: p.col, code: 'UNRESOLVED_ALIAS', message: 'Unresolved alias *' + n.source + ': the anchor must be defined earlier in the same document.', doc: di + 1 }); }
        }
      });
    } catch (e) { /* best effort */ }
    if (errors.length) return;
    try { d.toJS({ maxAliasCount: LIMITS.maxAlias }); } catch (e) {
      const m = String(e && e.message || e);
      if (/alias count/i.test(m)) { limitHit = lim('Too many alias references (limit ' + LIMITS.maxAlias + '). This looks like an alias expansion bomb and was refused.', 'alias'); }
      else errors.push({ line: 0, col: 0, code: 'TOJS', message: m.split('\n')[0], doc: di + 1 });
      return;
    }
    try {
      YAML.visit(d, {
        Scalar(key, n) {
          if (n.type !== 'PLAIN' || !n.range) return;
          const src = n.source !== undefined ? n.source : String(n.value);
          let msg = null, code = null;
          if (typeof n.value === 'string' && Y11_BOOL.test(src)) { code = 'YAML11_BOOL'; msg = '"' + src + '" is a string in YAML 1.2, but YAML 1.1 parsers (PyYAML, Ansible, older tools) read it as a boolean. Quote it if you mean text.'; }
          else if (typeof n.value === 'number' && Y11_OCTAL.test(src)) { code = 'YAML11_OCTAL'; msg = src + ' is decimal ' + n.value + ' in YAML 1.2, but YAML 1.1 parsers read it as octal. For file modes quote it or use 0o' + src.replace(/^[-+]?0/, '') + '.'; }
          else if (typeof n.value === 'string' && Y11_SEXA.test(src)) { code = 'YAML11_SEXAGESIMAL'; msg = src + ' is a string in YAML 1.2, but YAML 1.1 parsers read it as a base-60 number. Quote it if you mean text.'; }
          if (msg) { const p = pos(lc, n.range[0]); warnings.push({ line: p.line, col: p.col, code, message: msg, doc: di + 1 }); }
        }
      });
    } catch (e) { /* walking is best effort */ }
  });
  if (limitHit) return limitHit;
  return { ok: errors.length === 0, error: null, errors, warnings, docCount: docs.length };
}

export function toJSON(text) {
  const a = analyze(text);
  if (a.error) return { error: a.error.message };
  if (!a.ok) return { error: 'Fix the YAML errors first (' + a.errors.length + ').' };
  const { docs } = parseAll(text);
  const notes = [];
  const vals = docs.map(d => d.toJS({ maxAliasCount: LIMITS.maxAlias }));
  const json = JSON.stringify(vals.length === 1 ? vals[0] : vals, (k, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) { notes.push('A value that is not a finite number (' + v + ') cannot be written in JSON and became null.'); return null; }
    if (typeof v === 'bigint') { notes.push('A big integer was written as a string.'); return v.toString(); }
    return v;
  }, 2);
  if (docs.length > 1) notes.push('The input has ' + docs.length + ' documents, so the JSON is an array.');
  return { json: json === undefined ? 'null' : json, notes: Array.from(new Set(notes)) };
}

function valueKey(text) {
  const { docs } = parseAll(text);
  return JSON.stringify(docs.map(d => d.toJS({ maxAliasCount: LIMITS.maxAlias })), (k, v) => typeof v === 'bigint' ? 'bigint:' + v : (typeof v === 'number' && !Number.isFinite(v) ? 'num:' + v : v));
}

const STEPS = [
  { id: 'bom', neutral: true, text: 'Remove a byte order mark at the start', fn: s => s.replace(/^\uFEFF/, '') },
  { id: 'crlf', neutral: true, text: 'Change Windows line endings (CRLF) to LF', fn: s => s.replace(/\r\n?/g, '\n') },
  { id: 'tabs', neutral: false, text: 'Replace tab characters in indentation with 2 spaces each', fn: s => s.split('\n').map(l => l.replace(/^[ \t]*\t[ \t]*/, m => m.replace(/\t/g, '  '))).join('\n') },
  { id: 'trailing', neutral: false, verified: true, text: 'Remove spaces at the end of lines', fn: s => s.replace(/[ \t]+$/gm, '') },
  { id: 'eof', neutral: false, verified: true, text: 'End the file with exactly one newline', fn: s => s.replace(/\n*$/, '\n') },
];

function countLines(s, re) { return (s.match(re) || []).length; }

export function repair(text) {
  const l = checkLimits(text);
  if (l) return { error: l.error.message };
  const before = analyze(text);
  const origValid = before.ok;
  let origKey = null;
  if (origValid) { try { origKey = valueKey(text); } catch (e) { return { error: 'Cannot read the input.' }; } }
  let cur = text; const steps = [];
  for (const st of STEPS) {
    const next = st.fn(cur);
    if (next === cur) continue;
    if (origValid) {
      let k; try { k = valueKey(next); } catch (e) { continue; }
      if (k !== origKey) continue; // would change the data: refuse
    } else if (st.verified) { continue; } // only syntax steps for invalid input
    const n = st.id === 'tabs' ? countLines(cur, /^[ \t]*\t/gm) : st.id === 'trailing' ? countLines(cur, /[ \t]+$/gm) : 1;
    steps.push({ id: st.id, text: st.text, count: n });
    cur = next;
  }
  const after = analyze(cur);
  let semantics;
  if (origValid) semantics = 'unchanged';
  else if (after.ok) semantics = 'review';
  else semantics = 'still-invalid';
  return { changed: cur !== text, text: cur, steps, validBefore: origValid, validAfter: after.ok, remainingErrors: after.errors, semantics };
}

export function diffLines(a, b, context) {
  context = context === undefined ? 2 : context;
  const A = a.split('\n'), B = b.split('\n');
  const n = A.length, m = B.length;
  if (n * m > 4000000) return 'Too large to show a line diff (' + n + ' x ' + m + ' lines).';
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { ops.push([' ', A[i], i + 1]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(['-', A[i], i + 1]); i++; }
    else { ops.push(['+', B[j], j + 1]); j++; }
  }
  while (i < n) { ops.push(['-', A[i], i + 1]); i++; }
  while (j < m) { ops.push(['+', B[j], j + 1]); j++; }
  const keep = new Array(ops.length).fill(false);
  ops.forEach((o, k) => { if (o[0] !== ' ') for (let x = Math.max(0, k - context); x <= Math.min(ops.length - 1, k + context); x++) keep[x] = true; });
  const vis = s => s.replace(/\t/g, '<TAB>').replace(/ +$/, x => x + '<EOL>').replace(/\r/g, '<CR>');
  const out = []; let gap = false;
  ops.forEach((o, k) => {
    if (!keep[k]) { gap = true; return; }
    if (gap && out.length) out.push('...'); gap = false;
    out.push(o[0] + ' ' + String(o[2]).padStart(4) + ' | ' + vis(o[1]));
  });
  return out.join('\n');
}


function unescPtr(p) { return p.replace(/~1/g, '/').replace(/~0/g, '~'); }

function locate(doc, lc, e) {
  const parts = e.instancePath ? e.instancePath.split('/').slice(1).map(unescPtr) : [];
  try {
    const extra = e.params && (e.params.additionalProperty !== undefined ? e.params.additionalProperty : e.params.unevaluatedProperty);
    if ((e.keyword === 'additionalProperties' || e.keyword === 'unevaluatedProperties') && extra !== undefined) {
      const m = parts.length ? doc.getIn(parts, true) : doc.contents;
      if (m && m.items) { const pr = m.items.find(x => x.key && String(x.key.value !== undefined ? x.key.value : x.key) === String(extra)); if (pr && pr.key && pr.key.range) return pos(lc, pr.key.range[0]); }
    }
    let node = parts.length ? doc.getIn(parts, true) : doc.contents;
    let i = parts.length;
    while (!(node && node.range) && i > 0) { i--; node = i ? doc.getIn(parts.slice(0, i), true) : doc.contents; }
    if (node && node.range) return pos(lc, node.range[0]);
  } catch (err) { /* fall through */ }
  return { line: 0, col: 0 };
}

function describe(e) {
  let m = e.message || 'is invalid';
  if (e.keyword === 'additionalProperties' && e.params) m = 'has an unknown property "' + e.params.additionalProperty + '"';
  else if (e.keyword === 'unevaluatedProperties' && e.params) m = 'has an unknown property "' + e.params.unevaluatedProperty + '"';
  else if (e.keyword === 'enum' && e.params && e.params.allowedValues) m = 'must be one of: ' + e.params.allowedValues.slice(0, 12).map(v => JSON.stringify(v)).join(', ');
  else if (e.keyword === 'type' && e.params) m = 'must be ' + e.params.type;
  return (e.instancePath || '(top level)') + ' ' + m;
}

// validate is an Ajv standalone function from vendor/schemas/<mode>.js. Returns schema errors with line and column.
export function schemaCheck(text, validate) {
  const a = analyze(text);
  if (a.error) return { error: a.error.message };
  if (!a.ok) return { error: 'Fix the YAML syntax errors first (' + a.errors.length + ').' };
  const { docs, lc } = parseAll(text);
  const errors = []; let total = 0;
  docs.forEach((d, di) => {
    let data; try { data = d.toJS({ maxAliasCount: LIMITS.maxAlias }); } catch (e) { return; }
    let ok; try { ok = validate(data); } catch (e) { errors.push({ line: 0, col: 0, doc: di + 1, path: '', keyword: 'internal', message: 'The schema validator failed: ' + String(e && e.message || e) }); return; }
    if (ok) return;
    const errs = validate.errors || []; total += errs.length;
    const alt = e => /\/(oneOf|anyOf)\//.test(e.schemaPath || '');
    const sorted = errs.filter(e => !alt(e)).concat(errs.filter(alt));
    sorted.slice(0, 30).forEach(e => { const p = locate(d, lc, e); errors.push({ line: p.line, col: p.col, doc: di + 1, path: e.instancePath, keyword: e.keyword, alternative: alt(e), message: describe(e) + (alt(e) ? ' (one of several allowed forms)' : '') }); });
  });
  return { ok: total === 0 && errors.length === 0, errors, total };
}

export const api = { analyze, toJSON, repair, diffLines, schemaCheck, LIMITS, yamlVersion: YAML ? 'yaml' : '' };
