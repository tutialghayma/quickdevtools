# Architecture

Static site. No backend, database or API.

    lib.js, lib2.js   pure logic (browser: window.DT, window.DT2; Node: module.exports)
    gen2.py           reads tool definitions, writes site/ (HTML, sitemap.xml, robots.txt, _headers)
    test.js, test2.js unit tests, run with Node
    base.txt          production base URL used for canonical, hreflang and sitemap
    gsc_token.txt     Google Search Console verification meta-tag value (public by nature)

## Build and deploy
Pull request: GitHub Actions runs tests and builds `site/`.
Merge to `main`: same, then `wrangler pages deploy site` (Direct Upload) to the existing Cloudflare Pages project `quickdevtools-bench`. The production URL does not change.
Secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are GitHub Actions secrets only.

## Pages
English at `/`, Arabic at `/ar/`. Each tool page has canonical and hreflang links, a short explanation, and related tools. Policy pages: privacy, about, contact.

## Security headers
`site/_headers` sets a Content-Security-Policy with `connect-src 'none'`, so pages cannot send data to any server. Keep it that way.

## Cost
Cloudflare Pages free plan, GitHub free plan, no paid add-ons.
