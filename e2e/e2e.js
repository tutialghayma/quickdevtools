// Browser end-to-end checks. Run: node e2e/e2e.js (needs playwright-core, axe-core, and Chrome via CHROME_PATH)
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright-core'); const BROWSER = process.env.BROWSER || 'chromium'; const launcher = pw[BROWSER];
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const SITE = path.resolve(__dirname, '..', 'site');
const hdr = fs.readFileSync(path.join(SITE, '_headers'), 'utf8');
const csp = (hdr.match(/Content-Security-Policy: (.*)/) || [])[1];
const swcsp = (hdr.match(/\/sw\.js\n(?:  .*\n)*?  Content-Security-Policy: (.*)/) || [])[1];
const mwcsp = (fs.readFileSync(path.join(__dirname, '..', 'functions', '_middleware.js'), 'utf8').match(/Content-Security-Policy': "([^"]+)"/) || [])[1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, p);
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404, { 'Content-Security-Policy': csp }); return r.end('nf'); }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain', 'Content-Security-Policy': p === '/sw.js' ? swcsp : csp }); r.end(fs.readFileSync(f));
});
let pass = 0, fail = 0; const fails = [];
function ok(c, m) { if (c) pass++; else { fail++; fails.push(m); } }
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await launcher.launch(BROWSER === 'chromium' ? { executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] } : {});
  const slugs = ['', 'ceph/', 'cidr/', 'split/', 'chmod/', 'umask/', 'cron/', 'systemd/', 'k8s/', 'yaml/', 'regex/', 'base64/', 'jwt/', 'privacy/', 'about/', 'contact/'];
  const pages = []; for (const s of slugs) { pages.push('/' + s); pages.push('/ar/' + s); }
  const axeSummary = [];
  for (const p of pages) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, colorScheme: scheme });
      const pg = await ctx.newPage(); const errs = [], ext = [];
      pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message));
      pg.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) ext.push(r.url()); });
      await pg.goto(base + p, { waitUntil: 'networkidle' });
      ok(errs.length === 0, p + ' ' + scheme + ' console/page errors: ' + errs.slice(0, 2).join(' | '));
      ok(ext.length === 0, p + ' external requests: ' + ext);
      ok(await pg.evaluate(() => document.documentElement.getAttribute('data-theme')) === scheme, p + ' theme follows ' + scheme);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), p + ' ' + scheme + ' no horizontal overflow at 390px');
      ok(await pg.evaluate(() => document.documentElement.dir) === (p.startsWith('/ar') ? 'rtl' : 'ltr'), p + ' dir');
      if (scheme === 'light') {
        const actx = await b.newContext({ viewport: { width: 390, height: 800 }, bypassCSP: true }); const ap = await actx.newPage();
        await ap.goto(base + p, { waitUntil: 'networkidle' }); await ap.addScriptTag({ content: axeSrc });
        const res = await ap.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.map(v => v.id + ':' + v.nodes.length)));
        axeSummary.push(p + ' ' + (res.join(',') || 'clean')); ok(res.length === 0, p + ' axe violations ' + res.join(',')); await actx.close();
      }
      await ctx.close();
    }
  }
  // functional: chmod, clipboard, theme toggle, 404
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, ...(BROWSER === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) });
  const pg = await ctx.newPage(); await pg.goto(base + '/chmod/', { waitUntil: 'networkidle' });
  const inputs = await pg.$$('input[type=text],input:not([type])'); await inputs[0].fill('640');
  const vals = await pg.$$eval('input', els => els.map(e => e.value)); ok(vals.includes('rw-r-----'), 'chmod 640 gives rw-r-----');
  await inputs[0].fill('999'); await pg.waitForTimeout(100);
  ok(/octal|digit/i.test(await pg.innerText('body')), 'chmod invalid octal shows an error');
  await inputs[0].fill('755');
  const btn = await pg.$('button.cp'); if (btn && BROWSER !== 'chromium') { await btn.click(); ok(true, 'copy button clickable without error on ' + BROWSER + ' (clipboard read needs Chromium permissions)'); } else if (btn) { await btn.click(); const clip = await pg.evaluate(() => navigator.clipboard.readText()); ok(/chmod|755|rwx/.test(clip), 'copy button writes to clipboard: ' + clip.slice(0, 30)); } else ok(false, 'copy button present');
  await pg.click('#theme'); const t1 = await pg.evaluate(() => document.documentElement.getAttribute('data-theme')); await pg.reload(); ok(await pg.evaluate(() => document.documentElement.getAttribute('data-theme')) === t1, 'theme toggle persists after reload');
  const cp = await ctx.newPage(); await cp.goto(base + '/ceph/', { waitUntil: 'networkidle' });
  ok(/77\.3 TiB/.test(await cp.innerText('#o')) && /327\.4 TiB/.test(await cp.innerText('#o')), 'ceph: default worked example shows raw 327.4 TiB and safe 77.3 TiB');
  await cp.fill('#pr', '8+3');
  ok(/Cannot place/.test(await cp.innerText('#o')) && /needs 11 hosts/.test(await cp.innerText('#o')), 'ceph: EC 8+3 on 6 hosts shows cannot-place, no capacity number');
  await cp.fill('#pr', '3'); await cp.fill('#hs', '3');
  ok(/Cannot restore protection/.test(await cp.innerText('#o')) && !/Safe usable/.test(await cp.innerText('#o')), 'ceph: 3 hosts size=3 lose 1 shows cannot-restore and no safe row');
  await cp.fill('#hs', '4');
  ok(/Safe usable/.test(await cp.innerText('#o')), 'ceph: 4 hosts size=3 lose 1 is feasible again');
  await cp.fill('#hs', '6');
  await cp.fill('#pr', '7');
  ok(/replication size|erasure coding/i.test(await cp.innerText('#o')), 'ceph: invalid protection shows an error');
  await cp.fill('#pr', '3'); await cp.fill('#sz', 'abc');
  ok(/positive number/i.test(await cp.innerText('#o')), 'ceph: non-numeric OSD size shows an error');
  await cp.fill('#sz', '12');
  const reqLog = []; ctx.on('request', r => reqLog.push(r.method() + ' ' + r.url() + ' ' + (r.postData() || '')));
  const rp = await ctx.newPage(); await rp.goto(base + '/regex/', { waitUntil: 'networkidle' });
  await rp.evaluate(() => { window.__gaps = 0; let last = performance.now(); setInterval(() => { const n = performance.now(); window.__gaps = Math.max(window.__gaps, n - last); last = n; }, 20); });
  await rp.fill('#p', '(a+)+$'); await rp.fill('#f', ''); const t0 = Date.now(); await rp.fill('#t', 'a'.repeat(30) + '!');
  await rp.waitForFunction(() => /catastrophic/.test(document.getElementById('o').innerText), null, { timeout: 4000 }).catch(() => {});
  ok(await rp.evaluate(() => window.__gaps) < 400, 'main thread stays responsive while catastrophic regex runs (max event-loop gap ms: ' + await rp.evaluate(() => Math.round(window.__gaps)) + ')');
  ok(/catastrophic/.test(await rp.innerText('#o')) && Date.now() - t0 < 4000, 'catastrophic regex is stopped by the worker timeout and the page stays responsive');
  await rp.fill('#p', '(\\d+)-(\\d+)'); await rp.fill('#t', 'x 10-20 y');
  await rp.waitForFunction(() => /10-20/.test(document.getElementById('o').innerText), null, { timeout: 3000 }).catch(() => {});
  ok(/10-20/.test(await rp.innerText('#o')), 'normal regex still matches after a timeout');
  ok(reqLog.length > 0 && reqLog.every(l => l.startsWith('GET ') && !/secret|eyJ|aaaa/.test(l)) && reqLog.every(l => !l.split(' ')[1].includes('?')), 'only GET requests for static assets, no query strings or bodies carrying input (' + reqLog.length + ' requests)');
  // YAML tool: validate, warn, convert, repair with diff then apply, bomb refused, nothing sent
  const yp = await ctx.newPage(); const yReq = []; yp.on('request', r => yReq.push(r.method() + ' ' + r.url())); await yp.goto(base + '/yaml/', { waitUntil: 'networkidle' });
  ok(/Valid YAML/.test(await yp.innerText('#o')) && /"yes"/.test(await yp.innerText('#o')), 'yaml: default sample is valid and warns about unquoted yes');
  await yp.fill('#i', 'a:\n\t- b\n'); ok(/Not valid/.test(await yp.innerText('#o')) && /line 2/.test(await yp.innerText('#o')), 'yaml: tab error shows line number');
  await yp.click('#r'); ok(/<TAB>/.test(await yp.innerText('#o2')) && /check that the structure/.test(await yp.innerText('#o2')), 'yaml: repair shows diff and a review warning');
  ok((await yp.inputValue('#i')).includes('\t'), 'yaml: text unchanged until Apply is pressed');
  await yp.click('#ap'); ok(await yp.inputValue('#i') === 'a:\n  - b\n' && /Valid YAML/.test(await yp.innerText('#o')), 'yaml: Apply writes the repaired text');
  await yp.fill('#i', 'a: 1\nb: [x\nc: 3\n'); await yp.click('#o a.jl'); ok(await yp.evaluate(() => { const t = document.getElementById('i'); return document.activeElement === t && t.selectionStart !== t.selectionEnd && /\n/.test(t.value.slice(0, t.selectionStart)) && t.value.slice(t.selectionStart, t.selectionEnd).length > 0; }), 'yaml: clicking an error selects its line in the text box');
  await yp.fill('#i', 'a: 1\nb: [x, y]\n'); await yp.click('#j'); ok(/"b": \[/.test(await yp.innerText('#o2')), 'yaml: convert to JSON');
  await yp.fill('#i', '['.repeat(5000) + ']'.repeat(5000)); ok(/deeper than/.test(await yp.innerText('#o')), 'yaml: deep nesting refused without freezing');
  ok(yReq.every(l => l.startsWith('GET ' + base)), 'yaml: no requests leave the origin');
  await yp.selectOption('#m', 'github-actions'); await yp.fill('#i', 'on: push\nunknown_key: 1\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo\n');
  await yp.waitForFunction(() => /Schema errors/.test(document.getElementById('o').innerText), null, { timeout: 5000 }).catch(() => {});
  ok(/Schema errors/.test(await yp.innerText('#o')) && /line 2/.test(await yp.innerText('#o')) && /unknown_key/.test(await yp.innerText('#o')), 'yaml: GitHub Actions schema error with line number (validator loaded under strict CSP)');
  await yp.fill('#i', 'on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo\n');
  await yp.waitForFunction(() => /Matches the schema/.test(document.getElementById('o').innerText), null, { timeout: 5000 }).catch(() => {});
  ok(/Matches the schema/.test(await yp.innerText('#o')) && /structure and types only/.test(await yp.innerText('#o')), 'yaml: valid workflow matches schema and the label says structure and types only');
  await yp.selectOption('#m', 'compose'); await yp.fill('#i', 'services:\n  web:\n    image: nginx\n    bogus_option: true\n');
  await yp.waitForFunction(() => /Schema errors/.test(document.getElementById('o').innerText), null, { timeout: 5000 }).catch(() => {});
  ok(/line 4/.test(await yp.innerText('#o')) && /bogus_option/.test(await yp.innerText('#o')), 'yaml: Compose schema error with line number');
  ok(yReq.every(l => l.startsWith('GET ' + base)), 'yaml: schema files are same-origin requests only');
  await yp.selectOption('#m', 'kubernetes');
  await yp.fill('#i', 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: three\n  selector:\n    matchLabels: {app: web}\n  template:\n    metadata:\n      labels: {app: web}\n    spec:\n      containers:\n        - name: web\n          image: nginx\n---\napiVersion: v1\nkind: Secret\nmetadata:\n  name: s\n');
  await yp.waitForFunction(() => /Schema errors/.test(document.getElementById('o').innerText), null, { timeout: 15000 }).catch(() => {});
  ok(/Schema errors/.test(await yp.innerText('#o')) && /replicas must be integer/.test(await yp.innerText('#o')) && /line 6/.test(await yp.innerText('#o')), 'yaml: Kubernetes Deployment schema error with line number');
  ok((await yp.innerText('#o')).split('Schema check:').length === 2, 'yaml: schema result appears once even when the schema file loads while typing');
  ok(/Not checked \(no bundled schema for this kind\): Secret/.test(await yp.innerText('#o')), 'yaml: Kubernetes unsupported kind is listed as not checked');
  ok(yReq.every(l => l.startsWith('GET ' + base)), 'yaml: Kubernetes schema files are same-origin requests only');
  await yp.fill('#i', 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: c\ndata:\n  k: v\n');
  await yp.waitForFunction(() => /Matches the schema/.test(document.getElementById('o').innerText), null, { timeout: 5000 }).catch(() => {});
  ok(/Matches the schema/.test(await yp.innerText('#o')) && /structure and types only/.test(await yp.innerText('#o')), 'yaml: valid ConfigMap matches and the label says structure and types only');
  const r404 = await pg.goto(base + '/no-such-page'); ok(r404.status() === 404, '404 status for unknown path');
  ok(!/^\/\*$/m.test(hdr) && /connect-src 'self'/.test(swcsp || '') && /connect-src 'none'/.test(csp), 'headers: no /* rule (it would add the page CSP to /sw.js), /sw.js has its own CSP, pages keep connect-src none');
  ok(mwcsp === csp, 'functions/_middleware.js CSP matches the _headers page CSP (middleware re-adds page headers to 404 responses)');
  if (BROWSER === 'chromium') {
    const sctx = await b.newContext(); const sp = await sctx.newPage(); const serr = [];
    sp.on('console', m => { if (m.type() === 'error') serr.push(m.text()); }); sp.on('pageerror', e => serr.push(e.message));
    await sp.goto(base + '/', { waitUntil: 'networkidle' });
    await sp.evaluate(() => navigator.serviceWorker.ready).catch(() => {});
    await sp.reload({ waitUntil: 'networkidle' });
    ok(await sp.evaluate(() => !!navigator.serviceWorker.controller), 'pwa: service worker installs under the strict CSP and controls the page');
    await sctx.setOffline(true);
    for (const u of ['/', '/ar/', '/yaml/', '/cron/', '/ar/systemd/', '/no-such-page']) {
      const r = await sp.goto(base + u).catch(() => null);
      if (u === '/no-such-page') ok(!r || r.status() !== 200, 'pwa: unknown path is not served as a page offline');
      else ok(r && r.status() === 200 && (await sp.title()).length > 5, 'pwa: ' + u + ' loads offline');
    }
    const yp2 = await sctx.newPage(); await yp2.goto(base + '/yaml/'); await yp2.fill('#i', 'a: 1\nb: [');
    await yp2.waitForFunction(() => /error/i.test(document.getElementById('o').innerText), null, { timeout: 5000 }).catch(() => {});
    ok(/line 2/.test(await yp2.innerText('#o')), 'pwa: YAML validator works offline');
    ok(serr.length === 0, 'pwa: no console errors ' + serr.slice(0, 2).join(' | '));
    await sctx.close();
  }
  await b.close(); srv.close();
  console.log('e2e assertions: ' + (pass + fail) + ' passed: ' + pass + ' failed: ' + fail); console.log(axeSummary.filter(s => !/clean$/.test(s)).slice(0, 12).join('\n'));
  fails.slice(0, 15).forEach(f => console.log('FAIL', f)); process.exit(fail ? 1 : 0);
})();
