# Contributing

Read AGENTS.md first. Short version:

1. Work from an Issue. Branch: `feature/<name>` or `fix/<name>`.
2. `node test.js && node test2.js && python3 gen2.py`, then open `site/index.html` through a local server (`python3 -m http.server -d site`).
3. Open a Pull Request to `main`. CI must pass before merge. Describe what changed and how you checked it.
4. Never commit secrets. Never push to main directly.

## Rollback
If a bad version reaches production:
1. Fastest: revert the merge. On GitHub open the merged PR, click Revert, merge the revert PR. CI redeploys the previous good state.
2. Cloudflare dashboard: Workers & Pages, project `quickdevtools-bench`, Deployments, pick the last good deployment, Rollback (or "Retry deployment" of it).
3. Then open an Issue describing the failure and add a test that would have caught it.

## Reporting problems
Open an Issue. Do not post secrets or private hostnames.
