# QuickDevTools

Free, private, browser-based tools for Linux, networking and Kubernetes. English and Arabic pages. No server, no tracking, no data leaves the browser.

Tools: CIDR calculator, subnet splitter, chmod, umask, cron explainer, systemd timer generator, Kubernetes resource calculator, regex tester, Base64/URL, JWT decoder.

## Build and test

    node test.js && node test2.js && python3 gen2.py

Output goes to `site/`. Tests compare results against real `chmod`, `umask` and `systemd-analyze` (test2.js needs Linux with systemd).

Deployed with Cloudflare Pages (build command above, output directory `site`, branch `main`).

Report wrong results or request tools in the Issues tab. Do not post secrets.
