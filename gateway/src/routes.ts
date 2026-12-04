export type Upstream = 'auth' | 'core' | 'integrations' | 'frontend';
export interface Route { upstream: Upstream; authenticated: boolean; prefix?: string; replacement?: string }

export function resolveRoute(method: string, path: string): Route | undefined {
  if (/%2e|%2f|%5c|\\|\/\//i.test(path) || new URL(path, 'http://gateway').pathname !== path) return;
  if (method === 'POST' && /^\/api\/auth\/(login|register|register\/seller|refresh|logout|oauth2\/exchange)$/.test(path)) {
    return { upstream: 'auth', authenticated: false };
  }
  // A merchant who signed up with Google or GitHub confirms a CPF or CNPJ with their own access token.
  if (method === 'POST' && path === '/api/auth/me/document') {
    return { upstream: 'auth', authenticated: true };
  }
  // Acceptance of the Terms of Use and the Privacy Policy (docs/legal/README.md), by the account's own token.
  if ((method === 'GET' || method === 'POST') && path === '/api/auth/me/legal') {
    return { upstream: 'auth', authenticated: true };
  }
  if (method === 'GET' && (path === '/.well-known/jwks.json' || path === '/api/auth/providers' || path === '/api/auth/legal' ||
      /^\/(oauth2\/authorization|login\/oauth2\/code)\/(google|github|mercadopago)$/.test(path))) {
    return { upstream: 'auth', authenticated: false };
  }
  if (method === 'POST' && path === '/api/payments/webhooks/mercadopago') {
    return { upstream: 'integrations', authenticated: false,
      prefix: '/api/payments/webhooks/mercadopago', replacement: '/payments/webhook' };
  }
  if (method === 'POST' && path === '/api/billing/webhooks/asaas') {
    return { upstream: 'integrations', authenticated: false,
      prefix: '/api/billing/webhooks/asaas', replacement: '/billing/webhook' };
  }
  if (method === 'GET' && path.startsWith('/api/core/public/')) {
    return { upstream: 'core', authenticated: false, prefix: '/api/core' };
  }
  if (/^\/api\/core\/(stores|customers|orders)(\/|$)/.test(path)) {
    return { upstream: 'core', authenticated: true, prefix: '/api/core' };
  }
  // The signup form's CNPJ check (Receita Federal open data) happens before an account exists.
  if (method === 'POST' && path === '/api/integrations/tax-ids/lookup') {
    return { upstream: 'integrations', authenticated: false, prefix: '/api/integrations' };
  }
  if (method === 'POST' && path === '/api/integrations/shipping/quotes') {
    return { upstream: 'integrations', authenticated: true, prefix: '/api/integrations' };
  }
  // Store images (integration-hub media module): reserve an upload, finalize it, read its state. The seller's own
  // token goes through; the hub then confirms with the core that the store is theirs. The bytes never pass here:
  // the browser PUTs them straight to the signed storage URL.
  if ((method === 'POST' && /^\/api\/integrations\/media\/stores\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/uploads(\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/finalize)?$/i.test(path)) ||
      (method === 'GET' && /^\/api\/integrations\/media\/stores\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(path))) {
    return { upstream: 'integrations', authenticated: true, prefix: '/api/integrations' };
  }
  if (method === 'POST' && /^\/api\/integrations\/webhooks\/[a-z0-9-]+$/.test(path)) {
    return { upstream: 'integrations', authenticated: false, prefix: '/api/integrations' };
  }
  if (/^\/(api|internal|oauth2|login|\.well-known|actuator|docs|swagger-ui|v3)(\/|$)/.test(path)) return;
  if (method === 'GET' || method === 'HEAD') return { upstream: 'frontend', authenticated: false };
}

export function upstreamPath(path: string, route: Route): string {
  if (!route.prefix) return path;
  const replacement = route.replacement ?? (route.upstream === 'core' ? '/api' : '');
  return replacement + path.slice(route.prefix.length);
}
