# AGENTS.md

Rules for any human or AI contributor (Codex, ChatGPT, others) working on QuickDevTools.

## Hard rules
- Zero budget. Do not add paid services, paid APIs, trials or anything needing a card.
- Never commit credentials, tokens, API keys, passwords or private data. Secrets live only in GitHub Actions secrets.
- Tools run entirely in the browser. Do not send user input to any server. Do not log or store tokens, passwords or pasted text.
- No third-party scripts, trackers or ads without a written decision in an Issue and an update to the privacy page first.
- Do not copy design, text or code from other sites. Write original code and content.
- Do not claim unverified numbers (traffic, earnings, rankings).

## Workflow
1. Open or pick an Issue. 2. Branch from main: `feature/<short-name>` or `fix/<short-name>`. 3. Change code and add tests. 4. Run `node test.js && node test2.js && python3 gen2.py` and open `site/` locally. 5. Open a Pull Request. CI must pass. 6. Merge to main deploys automatically.
Never push directly to main.

## Where things are
- `lib.js`, `lib2.js`: pure logic, no DOM. Every function needs tests in `test.js` / `test2.js`, including invalid input. Compare against real tools (chmod, umask, systemd-analyze) where one exists.
- `gen2.py`: generates all pages (English and Arabic) from tool definitions into `site/`. Each tool has `en`, `ar`, and `js`.
- `.github/workflows/deploy.yml`: test, then deploy to Cloudflare Pages.

## Adding a tool
Add logic and tests first, then a `TOOL['name']` entry with English and Arabic text, add it to `TOOLS` and `CAT`, regenerate, check desktop, mobile, dark mode and RTL. Include a useful explanation, examples and limits on the page. Pick tools from evidence of demand (see ROADMAP.md), not ease.

## Done means
Tests pass, results match the reference tool, both languages work, no horizontal scroll at 390px, privacy rules respected, docs updated.
