// Rebuilds vendor/yaml-tool.js from yamltool-src.js and the "yaml" package. Run: npm run build:yaml
import { build } from 'esbuild';
await build({ stdin: { contents: "import {api} from './yamltool-src.js';globalThis.YT=api;", resolveDir: process.cwd() }, bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none', banner: { js: '/* QuickDevTools YAML tool. Includes yaml (eemeli, ISC license). Source: yamltool-src.js */' }, outfile: 'vendor/yaml-tool.js' });
