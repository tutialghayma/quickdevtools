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

// Kubernetes: per-kind validators from yannh/kubernetes-json-schema (Apache-2.0), fetched from a pinned commit and checked against sha256 in schemas/k8s-sources.json.
{
  const crypto = await import('crypto'); const os = await import('os');
  const src = JSON.parse(fs.readFileSync('schemas/k8s-sources.json', 'utf8'));
  const cache = path.join(os.tmpdir(), 'qdt-k8s-' + src.commit.slice(0, 12)); fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync('.tmp-schemas', { recursive: true });
  for (const [kind, info] of Object.entries(src.kinds)) {
    const cf = path.join(cache, info.file); let buf = fs.existsSync(cf) ? fs.readFileSync(cf) : null;
    if (!buf || crypto.createHash('sha256').update(buf).digest('hex') !== info.sha256) {
      const res = await fetch(info.url); if (!res.ok) throw new Error('fetch failed ' + info.url + ' ' + res.status);
      buf = Buffer.from(await res.arrayBuffer()); fs.writeFileSync(cf, buf);
    }
    const sum = crypto.createHash('sha256').update(buf).digest('hex');
    if (sum !== info.sha256) throw new Error('sha256 mismatch for ' + info.file + ': ' + sum);
    const ajv = new Ajv({ code: { source: true, optimize: true }, allErrors: true, strict: false, allowUnionTypes: true, validateFormats: false, logger: false });
    const validate = ajv.compile(JSON.parse(buf.toString('utf8')));
    const mode = 'k8s-' + kind.toLowerCase(); const tmp = `.tmp-schemas/${mode}.cjs`; fs.writeFileSync(tmp, standaloneCode(ajv, validate));
    await build({ stdin: { contents: `import v from './${mode}.cjs';(globalThis.YTSchemas=globalThis.YTSchemas||{})['${mode}']=v;`, resolveDir: path.resolve('.tmp-schemas') }, bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none', outfile: `vendor/schemas/${mode}.js` });
    console.log(mode, fs.statSync(`vendor/schemas/${mode}.js`).size, 'bytes');
  }
  fs.rmSync('.tmp-schemas', { recursive: true });
}
