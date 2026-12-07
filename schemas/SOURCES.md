# Bundled JSON Schemas

Each schema is validated at build time by Ajv (standalone code, no eval) and shipped as plain JavaScript in vendor/schemas/.
Rebuild with `npm run build:schemas`.

| Mode | Source (pinned commit) | License |
| --- | --- | --- |
| GitHub Actions workflow | https://github.com/SchemaStore/schemastore/blob/a59b634656384ee836defa8aab5fe3f0ff3718d5/src/schemas/json/github-workflow.json (committed 2026-11-19) | Apache-2.0 (SchemaStore) |
| Docker Compose | https://github.com/compose-spec/compose-spec/blob/6b3a2a93e77c30ded1aa8264307e74d1208a6eae/schema/compose-spec.json (committed 2026-11-17) | Apache-2.0 (Compose Specification) |

Schema validation checks structure and types only. It does not prove that a tool accepts the file at runtime.
