# AGENTS.md

Este arquivo orienta agentes de IA e desenvolvedores humanos trabalhando neste repositório. Leia antes de gerar ou alterar código.

## Visão geral do projeto

**Syndetis** (`https://syndetis.online`) é uma plataforma SaaS voltada inicialmente para **lojas virtuais (e-commerce)**, com arquitetura modular preparada para evoluir futuramente para outros modelos de negócio (cardápios digitais e bilheterias de eventos). Consulte [PRODUCT.md](PRODUCT.md) para posicionamento, planos, marca e princípios de produto.

O diferencial do produto é a **Sessão Maker**: uma interface de customização visual modular. Em vez de gerar código dinâmico, o sistema serializa as escolhas de estilo (templates, seções, posicionamento livre, temas, paletas e fontes) em objetos JSON persistidos em colunas `JSONB` no PostgreSQL e interpretados dinamicamente pelo frontend, sem necessidade de novo deploy.

Arquitetura de **microsserviços desacoplados e poliglotas** — cada serviço usa a stack mais adequada ao seu perfil de execução.

## Arquitetura

```text
Frontend (React SPA / Cloudflare Worker em produção)
        │
        ▼
   API Gateway (Express 5 / TypeScript) ── allowlist de rotas, rate limit, validação JWT local via JWKS
        │
        ├──► auth-service        (Kotlin 2.3 + Spring Boot 4.1, Maven)
        ├──► core-service        (Kotlin 2.3 + Spring Boot 4.1, Maven)
        └──► integration-hub     (NestJS 12 + TypeScript + BullMQ + Redis)
```

### `auth-service` (Kotlin + Spring Boot 4.1, Maven)
- Cadastro de compradores (`/api/auth/register`) e lojistas (`/api/auth/register/seller`), login local (BCrypt, limite de 72 bytes UTF-8) e OAuth2 (Google, GitHub e Mercado Pago).
- Emissão e validação de JWT (`RS256`), com endpoint público `/.well-known/jwks.json` e suporte a rotação graciosa via chave pública anterior.
- Refresh token opaco armazenado hasheado com rotação a cada uso e revogação de família em caso de reuso.
- Verificação opcional de CNPJ na Receita Federal (selo *Verificado Syndetis*) e aceite versionado de Termos de Uso e Política de Privacidade.
- Banco: PostgreSQL `syndetis_auth` (Flyway `V1`–`V6`, sem `V4`).

### `core-service` (Kotlin + Spring Boot 4.1, Maven)
- Lojas, catálogo (categorias e produtos com soft-delete), estoque com lock pessimista, clientes/endereços, pedidos idempotentes com expiração de reserva e rastreio público por código (`XXXX-XXXX`).
- **Sessão Maker:** rascunho/publicação em `JSONB` com `ETag`/`If-Match`, 13 templates registrados no servidor (`ecommerce` + 12 modelos visuais) e política por plano (`Standard` R$ 29 / `Maker` R$ 49).
- Pagamentos por loja via OAuth do Mercado Pago (tokens cifrados com AES-256-GCM em repouso; o dinheiro cai direto na conta do lojista), assinaturas SaaS via Asaas (hoje em Sandbox) e cota diária de IA (`AiQuotaService`).
- Publicação de eventos de pedido em Redis Streams (`syndetis:core-events`).
- Banco: PostgreSQL `syndetis_core` (Flyway `V1`–`V12`, `V10` reservada para mídia).

### `integration-hub` (NestJS 12 + TypeScript + BullMQ)
- **Integrações reais ativas:** Mercado Pago (Checkout Pro, OAuth PKCE, validação HMAC de webhooks), Receita Federal via BrasilAPI (CNPJ/MEI), Asaas v3 (assinaturas SaaS, hoje restrito a Sandbox), pipeline de upload assinado de imagens S3 + Sharp (WebP, cota atômica em Redis Lua, desabilitado por padrão com `MEDIA_ENABLED=false`) e consumo de eventos do core via Redis Streams.
- **Ainda em stub/log (pendentes de provedor real):** cálculo de frete (Correios/Melhor Envio), envio de e-mails (`LogMailProvider`), WhatsApp (`LogWhatsAppProvider`) e processador de webhooks genéricos.

### `gateway` (Express 5 + TypeScript)
- Ponto de entrada único atrás do Caddy (homologação) ou Cloudflare Worker + Caddy (AWS).
- Allowlist explícita de rotas, remoção de headers de spoofing, validação local de JWT RS256 via JWKS com cache, limites de tamanho de payload (`2 MiB` geral, `16 KiB` em `/api/auth/*`) e rate limit por IP.

### `frontend` (React 19 + TypeScript + Vite 8)
- SPA única que atende área institucional, painel administrativo, Sessão Maker, vitrine pública (`/lojas/:slug`) e acompanhamento de pedidos (`/pedidos/:orderId`, `/lojas/:slug/pedidos`).
- Design system Echo UI + Liquid Glass documentado em [frontend/DESIGN.md](frontend/DESIGN.md).

## Decisões de arquitetura importantes

- **Validação de token:** Gateway, `core-service` e `integration-hub` validam o JWT localmente via chave pública exposta em `/.well-known/jwks.json` pelo `auth-service` ([ADR 0001](docs/architecture/adr/0001-jwt-validado-localmente.md)).
- **Tokens:** access token JWT de vida curta (10 min por padrão); refresh token opaco, armazenado hasheado no banco do `auth-service`, com rotação a cada uso e revogação de família.
- **Layout declarativo:** cada loja tem seu `layout_config` em JSONB validado no servidor ([ADR 0002](docs/architecture/adr/0002-layout-como-json.md), [ADR 0003](docs/architecture/adr/0003-posicao-livre-no-layout.md)).
- **Pagamentos diretos ao lojista:** cada loja conecta sua própria conta Mercado Pago via OAuth ([ADR 0005](docs/architecture/adr/0005-mercado-pago-por-oauth.md)); estornos financeiros são operados pelo lojista na própria conta.
- **CNPJ opcional e selo:** CPF é recusado para lojistas ([ADR 0006](docs/architecture/adr/0006-lojista-somente-cnpj.md)); CNPJ é opcional e concede o selo *Verificado Syndetis* ([ADR 0007](docs/architecture/adr/0007-selo-verificado-syndetis.md)).
- Todas as ADRs estão indexadas em [docs/architecture/adr/README.md](docs/architecture/adr/README.md).

## Estrutura do repositório (monorepo)

```text
/
├── .github/                    (CI em workflows/ci.yml, templates de PR e Issues)
├── services/
│   ├── auth-service/           (Kotlin 2.3, Spring Boot 4.1, Maven)
│   ├── core-service/           (Kotlin 2.3, Spring Boot 4.1, Maven)
│   └── integration-hub/        (NestJS 12, TypeScript / Node.js)
├── gateway/                    (API Gateway, Express 5 / TypeScript + Caddyfiles)
├── frontend/                   (React 19 SPA + Cloudflare Worker)
├── packages/
│   └── store-contracts/        (contratos TypeScript/Zod compartilhados — Fase 0)
├── libs/                       (reservado para código Kotlin compartilhado)
├── infra/                      (docker/, k8s/, neon/)
├── scripts/                    (aws/, ci/, demo-store/, homologation/, kubernetes/)
├── docs/                       (índice em docs/README.md)
├── docker-compose.yml          (ambiente local completo)
├── compose.homologation.yml    (homologação com Caddy)
└── compose.aws.yml             (implantação EC2 atrás da Cloudflare)
```

## Padrão de pastas — serviços Kotlin/Spring Boot

Aplicado em `auth-service` e `core-service` sob o pacote `com.syndetis.<servico>`:

```text
src/main/kotlin/com/syndetis/<servico>/
├── <Servico>Application.kt
├── config/          (SecurityConfig, JwtConfig, RsaKeyConfig, DatabaseUrlEnvironmentPostProcessor)
├── controller/      (endpoints REST)
├── service/         (regras de negócio)
├── repository/      (interfaces JPA / repositórios JDBC)
├── model/
│   ├── entity/      (@Entity — mapeamento do banco)
│   ├── dto/         (request/response — nunca expor entity diretamente na API)
│   └── enum/
├── security/        (filtros, guards e handlers do Spring Security)
└── exception/       (GlobalExceptionHandler + exceptions customizadas)
(+ pacotes de domínio específicos: document/ no auth-service; payment/ e event/ no core-service)

src/main/resources/
├── application.properties (+ perfis: homologation, kubernetes, oauth-*)
└── db/migration/    (Flyway, arquivos V1__..., V2__... numerados sequencialmente)
```

## Stack e convenções técnicas

| Item | Escolha |
|---|---|
| Build tool (Kotlin) | **Maven** com wrapper (`pom.xml`, `./mvnw` / `.\mvnw.cmd`) |
| Linguagem (auth/core) | Kotlin 2.3.21 / Java 21 |
| Framework (Kotlin) | Spring Boot 4.1.0 (WebMVC, Security, OAuth2 Client/Resource Server, Data JPA, Flyway) |
| Linguagem (gateway/hub/front) | TypeScript 6 / Node.js 22.12+ (`22.18+` em `packages/store-contracts`) |
| Frameworks (Node) | Express 5 (`gateway`), NestJS 12 + BullMQ (`integration-hub`), React 19 + Vite 8 (`frontend`) |
| Banco de dados | PostgreSQL 16 (local/RDS) ou Neon PostgreSQL 18; Redis 7 |
| Migrations | Flyway, versionadas (`V1__descricao.sql`) — nunca editar migration já aplicada |
| Autenticação | OAuth2 (Google, GitHub, Mercado Pago) + JWT (`RS256`) + BCrypt |
| Linter / Testes JS/TS | `oxlint`, `node --test` (`gateway`, `frontend`, `store-contracts`), `vitest` (`integration-hub`), Playwright (`frontend` E2E) |

## Convenções de código

- Pacotes sempre em **minúsculo** (`com.syndetis.*`).
- DTOs de request/response ficam separados das entidades JPA — nunca expor `@Entity` diretamente num endpoint.
- Toda alteração de schema passa por uma migration Flyway nova; nunca editar uma migration já aplicada.
- Cada microsserviço mantém seu próprio banco de dados — sem joins entre `syndetis_auth` e `syndetis_core`.
- Segredos nunca entram no Git (nem em exemplos ou logs); use os nomes das variáveis do [.env.example](.env.example).
- Ao alterar textos legais em `frontend/src/legal/`, mantenha sincronizadas as versões em `frontend/src/lib/legal-versions.ts` e `services/auth-service/src/main/resources/application.properties` (validado por `npm run test:legal`).

## Como rodar localmente

```bash
# Subir o ambiente completo (gateway em http://localhost:8080)
docker compose up -d --build
```

Para executar serviços individualmente com recarregamento local (usando Postgres/Redis do Compose):

```bash
docker compose up -d postgres redis
cd services/auth-service && ./mvnw spring-boot:run
cd services/core-service && ./mvnw spring-boot:run
cd services/integration-hub && npm ci && npm run start:dev
cd gateway && npm ci && npm run dev
cd frontend && npm ci && npm run dev
```

*(No Windows PowerShell, use `.\mvnw.cmd` nos serviços Maven com `JAVA_HOME` apontando para o JDK 21.)*

## Testes e CI

O pipeline em [.github/workflows/ci.yml](.github/workflows/ci.yml) roda automaticamente em `push` para `main`/`dev` e em todo `pull_request`:

- **`auth-service` e `core-service`:** `./mvnw -B test` (unitários + integração com PostgreSQL 16 via Testcontainers).
- **`integration-hub`:** `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`.
- **`gateway`:** `npm test` + validação dos Caddyfiles.
- **`frontend`:** `npm run lint`, `npm test` (unitários + paridade legal), `npm run build` e `npm run test:e2e` (Playwright).
- **`packages/store-contracts`:** `npm run check`, `npm run build`, `npm test`.
- **Smoke integrado:** `checkout-smoke` sobe o Compose completo e executa `scripts/ci/smoke-checkout.mjs`.

## Pendências conhecidas do produto

- [ ] Habilitar Asaas em produção (hoje restrito a Sandbox no `core-service` e `integration-hub`) e adicionar UI de contratação/gestão de assinatura no painel.
- [ ] Integrar provedores reais no `integration-hub` para e-mail, WhatsApp e frete (Correios/Melhor Envio), atualmente em stub.
- [ ] Integrar provedor real de IA para layout/imagens (cota diária já existe em `AiQuotaService`).
- [ ] Provisionar bucket S3/R2 para ativar o pipeline de upload de mídia (`MEDIA_ENABLED=true`).
- [ ] Evolução futura para outros domínios (cardápios digitais e bilheterias de eventos).
