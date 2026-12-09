// Cloudflare Pages applies _headers rules per request path, so unknown URLs answered by
// /404.html would otherwise return none of the page security headers. This middleware adds
// the same headers as the page rules in _headers to any 404 response. Keep SEC in sync with
// the page CSP in gen2.py (e2e asserts the two CSP strings match).
const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
export async function onRequest(context) {
  const response = await context.next();
  if (response.status !== 404) return response;
  const r = new Response(response.body, response);
  for (const k of Object.keys(SEC)) r.headers.set(k, SEC[k]);
  return r;
}
