# Syndetis Integration Hub

NestJS 12 + TypeScript + BullMQ + Redis Streams para integrações externas assíncronas. Porta local `3001`.

```sh
npm ci
npm run lint
npm test
npm run test:e2e
npm run build
npm run start:dev   # desenvolvimento com watch
npm run start:prod  # produção (dist/)
```

Use Node 22.12+. Variáveis aceitas e regras de validação ficam em `src/config/env.validation.ts`. Saúde em `/health` (verifica Redis) e `/health/live`; Swagger local em `/docs`.

## Estado das integrações

| Módulo | Status | Detalhes |
|---|---|---|
| **Mercado Pago** (`src/modules/payments/`) | **Real** | Checkout Pro (`/internal/payments/checkouts`, `/internal/payments/orders/:orderId`), OAuth2 PKCE por loja (`/internal/payments/oauth*`) e webhooks HMAC (`/payments/webhook` → fila `payments` → notificação/sync no `core-service`). |
| **Receita Federal / CNPJ** (`src/modules/receita/`) | **Real** | Consulta de CNPJ/MEI via BrasilAPI (`/tax-ids/lookup` público e `/internal/tax-ids/verify` interno com `X-Internal-Token`). Recusa CPF (ADR 0006). |
| **Upload de Mídia** (`src/modules/media/`) | **Real (desabilitado por padrão)** | URL pré-assinada S3 + recodificação WebP com `sharp` (remoção de EXIF) + cota atômica em Redis Lua (`/media/stores/:storeId/uploads*`). Requer `MEDIA_ENABLED=true` e bucket S3/R2 configurado. Ver [src/modules/media/README.md](src/modules/media/README.md). |
| **Asaas — Assinaturas** (`src/modules/billing/`) | **Real (Sandbox)** | API v3 do Asaas (`/internal/billing/subscriptions*` e `/billing/webhook` → fila `billing`). Atualmente travado na URL de Sandbox (`api-sandbox.asaas.com/v3`) e desabilitado por padrão (`BILLING_ENABLED=false`). |
| **Eventos do Core** (`src/modules/events/`) | **Real (pipeline)** | Consome `syndetis:core-events` (Redis Streams) e enfileira notificações de pedido nas filas `mail` e `whatsapp`. |
| **Frete** (`src/modules/shipping/`) | **Stub** | `StubShippingProvider` usa cálculo simulado (`/shipping/quotes`, exige JWT). Ainda sem integração com Correios ou Melhor Envio. |
| **E-mail e WhatsApp** (`mail/`, `whatsapp/`) | **Stub (log)** | `LogMailProvider` e `LogWhatsAppProvider` apenas registram no log; ainda sem provedor real de envio. |
| **Webhooks genéricos** (`webhooks/`) | **Parcial** | Validação HMAC (`x-signature-256`) e fila funcionam; `WebhooksProcessor` ainda apenas registra no log. |

## Documentação relacionada

- [Mercado Pago](../../docs/integrations/mercado-pago.md)
- [Receita Federal (CNPJ e MEI)](../../docs/integrations/receita-federal.md)
- [Assinaturas com Asaas](../../docs/integrations/assinaturas-asaas.md)
- [Módulo de Mídia](src/modules/media/README.md)
- [Homologação](../../docs/operations/homologacao.md)
