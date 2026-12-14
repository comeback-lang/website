// The headers cblang.dev is served with. tools/serve.mjs sends them with every file it
// serves to the tests in the browser, so each page is loaded under the policy it will meet;
// Caddy sets the same ones in production.
//
// The Content Security Policy allows nothing inline and nothing from another origin. Only
// WebAssembly may be compiled, for the programs that will run in the page.

export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join('; ');

export const headers = {
  'Content-Security-Policy': contentSecurityPolicy,
};
