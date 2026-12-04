import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'node:http';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { createApp } from '../dist/app.js';
import { loadConfig } from '../dist/config.js';

const servers = [];
async function listen(server) {
  if (typeof server === 'function') server = createServer(server);
  servers.push(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}
let base, config, privateKey, jwksReads = 0;
const subject = '6c09e7dc-c0c8-4b26-873c-380cf6ec6cca';
async function token({ issuer = 'syndetis-test', audience = 'syndetis', expiration = '5m', role = 'CUSTOMER' } = {}) {
  return new SignJWT({ role, email: 'test@example.com' }).setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .setSubject(subject).setIssuer(issuer).setAudience(audience).setExpirationTime(expiration).sign(privateKey);
}
before(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  const jwk = { ...await exportJWK(pair.publicKey), kid: 'test', alg: 'RS256' };
  const upstream = await listen(createServer(async (request, response) => {
    response.setHeader('Content-Type', 'application/json');
    if (request.url === '/.well-known/jwks.json') { jwksReads++; response.end(JSON.stringify({ keys: [jwk] })); return; }
    let body = '';
    for await (const chunk of request) body += chunk;
    response.setHeader('ETag', '"7"');
    response.end(JSON.stringify({ path: request.url, method: request.method, headers: request.headers, body }));
  }));
  config = { ...loadConfig(), issuer: 'syndetis-test', authUrl: upstream, coreUrl: upstream,
    integrationsUrl: upstream, frontendUrl: upstream, jwksUrl: `${upstream}/.well-known/jwks.json` };
  base = await listen(createApp(config));
});
after(async () => { for (const server of servers.reverse()) { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); } });

describe('Gateway HTTP e validação RS256', () => {
  it('publica planos, autentica assinatura e encaminha token do webhook Asaas sem expor rotas internas', async () => {
    const catalog = await fetch(`${base}/api/core/public/plans`);
    assert.equal(catalog.status, 200); assert.equal((await catalog.json()).path, '/api/public/plans');
    assert.equal((await fetch(`${base}/api/core/stores/test/subscription`)).status, 401);
    assert.equal((await fetch(`${base}/internal/billing/subscriptions`, { method: 'POST' })).status, 404);
    const response = await fetch(`${base}/api/billing/webhooks/asaas`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'asaas-access-token': 'webhook-secret', 'x-internal-token': 'forged' },
      body: JSON.stringify({ id: 'evt_test', event: 'PAYMENT_RECEIVED' }) });
    const result = await response.json();
    assert.equal(result.path, '/billing/webhook'); assert.equal(result.headers['asaas-access-token'], 'webhook-secret');
    assert.equal(result.headers['x-internal-token'], undefined);
  });
  it('encaminha o catálogo público e preserva query e ETag', async () => {
    const response = await fetch(`${base}/api/core/public/stores/demo/products?page=2`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('etag'), '"7"');
    assert.equal((await response.json()).path, '/api/public/stores/demo/products?page=2');
  });
  it('consulta CNPJ sem conta e confirma documento só com token', async () => {
    const lookup = await fetch(`${base}/api/integrations/tax-ids/lookup`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: '33000167000101' }) });
    assert.equal(lookup.status, 200); assert.equal((await lookup.json()).path, '/tax-ids/lookup');
    assert.equal((await fetch(`${base}/api/integrations/internal/tax-ids/verify`, { method: 'POST' })).status, 404);
    assert.equal((await fetch(`${base}/api/auth/me/document`, { method: 'POST' })).status, 401);
    const confirm = await fetch(`${base}/api/auth/me/document`, { method: 'POST', headers: { Authorization: `Bearer ${await token({ role: 'SELLER' })}` } });
    assert.equal(confirm.status, 200); assert.equal((await confirm.json()).path, '/api/auth/me/document');
  });
  it('encaminha o login social do Mercado Pago ao auth e recusa provedores desconhecidos', async () => {
    const start = await fetch(`${base}/oauth2/authorization/mercadopago`, { redirect: 'manual' });
    assert.equal((await start.json()).path, '/oauth2/authorization/mercadopago');
    const back = await fetch(`${base}/login/oauth2/code/mercadopago?code=TG-1&state=abc`, { redirect: 'manual' });
    assert.equal((await back.json()).path, '/login/oauth2/code/mercadopago?code=TG-1&state=abc');
    assert.equal((await fetch(`${base}/oauth2/authorization/facebook`, { redirect: 'manual' })).status, 404);
  });
  it('encaminha uploads de imagem da loja ao hub somente com token e só nas três rotas de mídia', async () => {
    const media = '/api/integrations/media/stores/7b3cda7a-33f4-4f64-8eef-664b187d6ca5/uploads';
    assert.equal((await fetch(`${base}${media}`, { method: 'POST' })).status, 401);
    const auth = { Authorization: `Bearer ${await token({ role: 'SELLER' })}` };
    const created = await fetch(`${base}${media}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentType: 'image/png', bytes: 10 }) });
    assert.equal(created.status, 200);
    const forwarded = await created.json();
    assert.equal(forwarded.path, '/media/stores/7b3cda7a-33f4-4f64-8eef-664b187d6ca5/uploads'); assert.match(forwarded.headers.authorization, /^Bearer /);
    assert.equal((await (await fetch(`${base}${media}/4d28c395-3c72-43a0-b9c7-4ea0a621e388/finalize`, { method: 'POST', headers: auth })).json()).path,
      '/media/stores/7b3cda7a-33f4-4f64-8eef-664b187d6ca5/uploads/4d28c395-3c72-43a0-b9c7-4ea0a621e388/finalize');
    assert.equal((await (await fetch(`${base}${media}/4d28c395-3c72-43a0-b9c7-4ea0a621e388`, { headers: auth })).json()).path, '/media/stores/7b3cda7a-33f4-4f64-8eef-664b187d6ca5/uploads/4d28c395-3c72-43a0-b9c7-4ea0a621e388');
    assert.equal((await fetch(`${base}${media}/4d28c395-3c72-43a0-b9c7-4ea0a621e388`, { method: 'DELETE', headers: auth })).status, 404);
    assert.equal((await fetch(`${base}/api/integrations/media/stores/loja/uploads`, { method: 'POST', headers: auth })).status, 404);
  });
  it('lista logins sociais e devolve o Mercado Pago ao core sem token', async () => {
    assert.equal((await (await fetch(`${base}/api/auth/providers`)).json()).path, '/api/auth/providers');
    assert.equal((await (await fetch(`${base}/api/auth/legal`)).json()).path, '/api/auth/legal');
    assert.equal((await fetch(`${base}/api/auth/me/legal`)).status, 401);
    const legal = await fetch(`${base}/api/auth/me/legal`, { method: 'POST', headers: { Authorization: `Bearer ${await token({ role: 'SELLER' })}` } });
    assert.equal(legal.status, 200); assert.equal((await legal.json()).path, '/api/auth/me/legal');
    const callback = await fetch(`${base}/api/core/public/payments/mercadopago/callback?code=TG-1&state=abc`, { redirect: 'manual' });
    assert.equal((await callback.json()).path, '/api/public/payments/mercadopago/callback?code=TG-1&state=abc');
    assert.equal((await fetch(`${base}/api/core/stores/s/payments/mercadopago/authorize`, { method: 'POST' })).status, 401);
  });
  it('bloqueia pedidos sem autenticação', async () => { assert.equal((await fetch(`${base}/api/core/orders/me`)).status, 401); });
  it('rejeita token expirado, issuer/audience incorretos e role inválida', async () => {
    for (const options of [{ expiration: '-1s' }, { issuer: 'other' }, { audience: 'other' }, { role: 'ROOT' }]) {
      assert.equal((await fetch(`${base}/api/core/orders/me`, { headers: { Authorization: `Bearer ${await token(options)}` } })).status, 401);
    }
  });
  it('rejeita token adulterado', async () => {
    const value = await token();
    assert.equal((await fetch(`${base}/api/core/orders/me`, { headers: { Authorization: `Bearer ${value.slice(0, -12)}abcdefghijkl` } })).status, 401);
  });
  it('preserva JSON e idempotência, removendo identidades e credenciais internas forjadas', async () => {
    const body = JSON.stringify({ storeId: 'store', items: [{ productId: 'product', quantity: 1 }] });
    const response = await fetch(`${base}/api/core/orders`, { method: 'POST', body,
      headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', 'Idempotency-Key': 'test-order',
        'X-User-Role': 'ADMIN', 'X-Internal-Token': 'forged', 'X-Forwarded-For': '1.2.3.4' } });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.path, '/api/orders');
    assert.equal(result.body, body);
    assert.equal(result.headers['idempotency-key'], 'test-order');
    assert.equal(result.headers['x-user-role'], undefined);
    assert.equal(result.headers['x-internal-token'], undefined);
    assert.notEqual(result.headers['x-forwarded-for'], '1.2.3.4');
  });
  it('não expõe endpoints internos e bloqueia caminhos codificados', async () => {
    for (const path of ['/internal/payments/checkouts', '/actuator/health', '/api/auth/admin', '/api/core/public/%2Forders']) {
      assert.equal((await fetch(`${base}${path}`)).status, 404);
    }
  });
  it('preserva x-request-id e corpo assinados pelo Mercado Pago', async () => {
    const response = await fetch(`${base}/api/payments/webhooks/mercadopago?data.id=123&type=payment`, {
      method: 'POST', headers: { 'x-request-id': 'signed-request', 'x-signature': 'signed-value' }, body: '{"id":123}',
    });
    const result = await response.json();
    assert.equal(result.path, '/payments/webhook?data.id=123&type=payment');
    assert.equal(result.headers['x-request-id'], 'signed-request');
    assert.equal(result.headers['x-signature'], 'signed-value');
    assert.equal(result.body, '{"id":123}');
  });
  it('usa o cache JWKS nas requisições autenticadas', async () => {
    const headers = { Authorization: `Bearer ${await token()}` };
    for (let i = 0; i < 3; i++) assert.equal((await fetch(`${base}/api/core/orders/me`, { headers })).status, 200);
    assert.equal(jwksReads, 1);
  });
  it('limita tentativas de login', async () => {
    const limited = await listen(createApp({ ...config, authRateLimit: 2 }));
    for (let i = 0; i < 2; i++) assert.equal((await fetch(`${limited}/api/auth/login`, { method: 'POST' })).status, 200);
    assert.equal((await fetch(`${limited}/api/auth/login`, { method: 'POST' })).status, 429);
  });
  it('retorna erro controlado quando um serviço cai', async () => {
    const unavailable = await listen(createApp({ ...config, coreUrl: 'http://127.0.0.1:1' }));
    const response = await fetch(`${unavailable}/api/core/public/stores/demo`);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { message: 'Serviço temporariamente indisponível.' });
  });
});
