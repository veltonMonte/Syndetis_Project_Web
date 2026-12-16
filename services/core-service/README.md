# core-service

Kotlin 2.3 + Spring Boot 4.1 (Maven). Núcleo de regras de negócio de e-commerce da plataforma Syndetis. Porta local `8082`, banco `syndetis_core`.

> Atualmente atende exclusivamente **lojas virtuais (e-commerce)**. Cardápios digitais e bilheterias de eventos ficam fora do modelo e das rotas desta versão.

## Responsabilidades

- **Lojas e Sessão Maker (`/api/stores/**`, `/api/public/stores/{slug}`):** CRUD de lojas, rascunho (`draft`) e versão publicada (`published`) em `JSONB` com controle de concorrência via `ETag`/`If-Match`, 13 templates registrados no servidor (`ecommerce` + 12 modelos visuais), validação estrita de layout e selo `owner_verified` sincronizado do token JWT.
- **Catálogo e estoque:** categorias, produtos (soft-delete, busca/filtro/paginação), controle de estoque com lock pessimista ordenado por UUID (`inventory`, `stock_movements`).
- **Clientes e pedidos:** perfil e endereços privados, criação idempotente de pedidos (`Idempotency-Key` + `pg_advisory_xact_lock`), snapshot de preços/endereço, expiração automática de reservas (`OrderExpirationJob`), rastreio público por código (`GET /api/public/orders/{code}` sem PII) e eventos em Redis Streams (`syndetis:core-events`).
- **Pagamentos por loja (Mercado Pago OAuth):** cada loja conecta sua própria conta via OAuth2 + PKCE (`/api/stores/{storeId}/payments/mercadopago`), com tokens cifrados em repouso (`AES-256-GCM` via `PAYMENT_TOKEN_KEY`). O valor das vendas cai diretamente na conta do lojista; confirmações chegam via `integration-hub` com deduplicação em `payment_receipts`.
- **Planos, assinaturas e cota de IA:** catálogo de planos em `src/main/resources/billing/plans.json` (`STANDARD` R$ 29 / 100 produtos ativos; `MAKER` R$ 49 / 500 produtos ativos, edição estrutural e 30 requisições diárias de IA em `AiQuotaService` — provedor de IA pendente), gestão de assinaturas via Asaas (`/api/stores/{storeId}/subscription`, hoje restrito a Sandbox).

## Decisões e banco de dados

- **Build:** Maven (`pom.xml`, `./mvnw` / `.\mvnw.cmd`), Java 21, Kotlin 2.3.21, Spring Boot 4.1.0.
- **Banco:** PostgreSQL `syndetis_core`, separado do `auth-service`. Migrations Flyway `V1` a `V12` (`V10` reservada para mídia) — nunca editar migrations já aplicadas.
- **Autenticação:** Resource Server validando access tokens RS256 localmente via JWKS do `auth-service` (`iss`, `aud`, UUID `sub`, `role` em `CUSTOMER`/`SELLER`/`ADMIN`). Posse de loja conferida em serviço via `StoreAccessGuard`.

## Execução local

Com Docker Compose (recomendado):

```bash
docker compose up -d --build
```

Para executar isoladamente no host (usando Postgres, Redis e `auth-service` rodando):

```bash
cd services/core-service
./mvnw spring-boot:run   # ou .\mvnw.cmd spring-boot:run no PowerShell (JDK 21)
```

Consulte `http://localhost:8082/actuator/health` e `http://localhost:8082/swagger-ui.html`.

## Testes

```bash
./mvnw test   # executa testes unitários e integração com PostgreSQL 16 via Testcontainers (requer Docker)
```

Para rodar apenas testes unitários sem Docker:

```bash
./mvnw test -Dtest='com.syndetis.core.payment.*,com.syndetis.core.service.*,com.syndetis.core.config.*,com.syndetis.core.event.*'
```

## Documentação relacionada

- [Visão geral da arquitetura](../../docs/architecture/visao-geral.md)
- [Mercado Pago (OAuth e pagamentos)](../../docs/integrations/mercado-pago.md)
- [Planos e assinaturas](../../docs/product/planos-e-assinaturas.md)
- [Assinaturas com Asaas](../../docs/integrations/assinaturas-asaas.md)
