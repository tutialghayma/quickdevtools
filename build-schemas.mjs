// Compiles schemas/*.json into vendor/schemas/<mode>.js with Ajv standalone code (no new Function at runtime, so the strict CSP stays).
import fs from 'fs'; import path from 'path';
import Ajv from 'ajv'; import Ajv2020 from 'ajv/dist/2020.js'; import standaloneCode from 'ajv/dist/standalone/index.js'; import { build } from 'esbuild';
const modes = { 'github-actions': Ajv, 'compose': Ajv2020 };
fs.mkdirSync('vendor/schemas', { recursive: true }); fs.mkdirSync('.tmp-schemas', { recursive: true });
for (const [mode, Cls] of Object.entries(modes)) {
  const schema = JSON.parse(fs.readFileSync(`schemas/${mode}.json`, 'utf8'));
  const ajv = new Cls({ code: { source: true, optimize: true }, allErrors: true, strict: false, allowUnionTypes: true, formats: {} });
  const validate = ajv.compile(schema);
  const code = standaloneCode(ajv, validate);
  const tmp = `.tmp-schemas/${mode}.cjs`; fs.writeFileSync(tmp, code);
  await build({ stdin: { contents: `import v from './${mode}.cjs';(globalThis.YTSchemas=globalThis.YTSchemas||{})['${mode}']=v;`, resolveDir: path.resolve('.tmp-schemas') }, bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none', outfile: `vendor/schemas/${mode}.js` });
  console.log(mode, fs.statSync(`vendor/schemas/${mode}.js`).size, 'bytes');
}
fs.rmSync('.tmp-schemas', { recursive: true });
