# Syndetis Gateway

Gateway HTTP em TypeScript + Express 5. Ponto único de entrada do ambiente local/Docker/EC2: valida access tokens RS256 localmente via JWKS com cache, aplica allowlist de rotas, remove cabeçalhos forjados e impõe limites de taxa e tamanho de corpo.

## Rotas expostas (allowlist)

| Caminho público | Auth | Destino |
| --- | --- | --- |
| `/api/auth/*`, `/.well-known/jwks.json`, OAuth2 (`google`, `github`, `mercadopago`) | Público (exceto `/me/*`, que exige JWT) | `auth-service` |
| `/api/core/public/*` | Público | `core-service` (`/api/public/*`) |
| `/api/core/(stores\|customers\|orders)/*` | JWT RS256 | `core-service` (`/api/*`) |
| `/api/integrations/tax-ids/lookup` | Público | `integration-hub` (`/tax-ids/lookup`) |
| `/api/integrations/shipping/quotes` | JWT RS256 | `integration-hub` (`/shipping/quotes`) |
| `/api/integrations/media/stores/:storeId/uploads*` | JWT RS256 | `integration-hub` (`/media/...`) |
| `/api/payments/webhooks/mercadopago` | Assinatura MP | `integration-hub` (`/payments/webhook`) |
| `/api/billing/webhooks/asaas` | Token Asaas | `integration-hub` (`/billing/webhook`) |
| `/api/integrations/webhooks/:provider` | HMAC | `integration-hub` (`/webhooks/:provider`) |
| `/` e rotas da SPA | Público | `frontend` |

Endpoints `/internal`, `/actuator`, `/docs`, `/swagger-ui` e `/v3` são bloqueados com `404`. Cabeçalhos de identidade (`x-user-id`, `x-user-role`, `x-internal-token`, `x-real-ip`, `cf-connecting-ip`, etc.) são removidos antes do proxy.

## Comandos

```sh
npm ci
npm test
npm run dev
```

Node 22.12+ é obrigatório. Variáveis aceitas ficam em `src/config.ts`: `GATEWAY_PORT`, `PUBLIC_ORIGIN`, `AUTH_SERVICE_URL`, `CORE_SERVICE_URL`, `INTEGRATION_HUB_URL`, `FRONTEND_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, `PROXY_TIMEOUT_MS`, `AUTH_RATE_LIMIT`, `PUBLIC_READ_RATE_LIMIT`, `ORDER_LOOKUP_RATE_LIMIT`, `SHIPPING_RATE_LIMIT`, `MEDIA_RATE_LIMIT`, `WEBHOOK_RATE_LIMIT`, `TRUSTED_PROXY_HOPS`, `TRUSTED_PROXY_CIDRS`.

## Borda, proxy confiável e limites

- **Sem proxy (`TRUSTED_PROXY_HOPS=0`):** cabeçalhos de IP enviados pelo cliente são ignorados.
- **Com Caddy (`TRUSTED_PROXY_HOPS=1`):** exige `TRUSTED_PROXY_CIDRS` explícito (ex.: `172.30.0.2/32` em `compose.homologation.yml`).
  - `gateway/Caddyfile`: HTTPS direto em servidor próprio.
  - `gateway/Caddyfile.cloudflare`: EC2 atrás do Cloudflare Worker (`frontend/worker/index.ts`), exige cabeçalho compartilhado `X-Syndetis-Edge` (`EDGE_SECRET`) e normaliza o IP do cliente via `X-Syndetis-Client-IP`.
- **Tamanho do corpo:** máximo de `2 MiB` geral (`16 KiB` em `/api/auth/*`), timeout de 15 s, rejeita corpos comprimidos (`415`) e preserva os bytes exatos para validação HMAC dos webhooks. Uploads de imagem vão direto do navegador para URL pré-assinada S3 (não passam bytes pelo gateway).
- **Rate limit:** armazenado em memória por IP (adequado a 1 réplica; detalhes em [Limites do gateway](../docs/architecture/gateway-rate-limits.md)).

Consulte [AWS e Cloudflare](../docs/deployment/deploy-aws-cloudflare.md) e [Homologação](../docs/operations/homologacao.md) para publicação.
