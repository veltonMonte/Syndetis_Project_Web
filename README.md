# Syndetis Web Platform

[![CI Pipeline](https://github.com/veltonMonte/Syndetis_Project_Web/actions/workflows/ci.yml/badge.svg)](https://github.com/veltonMonte/Syndetis_Project_Web/actions)
![Java 21](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Kotlin 2.3](https://img.shields.io/badge/Kotlin-2.3-7F52FF?logo=kotlin)
![Spring Boot 4.1](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?logo=springboot)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)

> Plataforma SaaS de **lojas virtuais (e-commerce)** em preparação para lançamento comercial — com arquitetura desenhada para evoluir para outros modelos de negócio.

O grande diferencial da plataforma é a **Sessão Maker**: uma interface de customização visual modular onde as escolhas de layout, paletas, fontes, posicionamento e cards são serializadas em JSON, persistidas em colunas `JSONB` no PostgreSQL e interpretadas dinamicamente pelo frontend, permitindo personalizar a vitrine sem novo deploy.

---

## 🏛️ Arquitetura de Microsserviços

O ecossistema é baseado em microsserviços desacoplados e poliglotas:

```mermaid
graph TD
    Client[Cliente / Navegador] -->|HTTP / SPA| Gateway[API Gateway :8080<br/>Express + TypeScript]
    Gateway -->|SPA estática| Frontend[Frontend - React SPA :5173]

    subgraph Infraestrutura Local
        Gateway -->|/api/auth/* · OAuth2 · JWKS| AuthService[auth-service :8081<br/>Kotlin + Spring Boot 4.1]
        Gateway -->|/api/core/*| CoreService[core-service :8082<br/>Kotlin + Spring Boot 4.1]
        Gateway -->|/api/integrations/* · webhooks| IntegrationHub[integration-hub :3001<br/>NestJS + TypeScript]

        AuthService -.->|JWKS PublicKey| Gateway
        AuthService -.->|JWKS PublicKey| CoreService
        AuthService -.->|JWKS PublicKey| IntegrationHub

        AuthService --> DBAuth[(PostgreSQL: syndetis_auth)]
        CoreService --> DBCore[(PostgreSQL: syndetis_core)]
        CoreService -->|Redis Streams| Redis[(Redis: Streams / Filas / Cota de mídia)]
        IntegrationHub --> Redis
    end
```

### Serviços

| Serviço | Stack | Porta | Descrição |
|---|---|---|---|
| **[frontend/](frontend/)** | React 19 + TypeScript + Vite | `5173` | SPA para vitrine pública, checkout, painel do lojista e Sessão Maker |
| **[gateway/](gateway/)** | Express 5 + TypeScript | `8080` | Ponto único de entrada, allowlist de rotas, rate limit e validação JWT via JWKS |
| **[services/auth-service/](services/auth-service/)** | Kotlin 2.3 + Spring Boot 4.1 (Maven) | `8081` | Contas, login local e OAuth2 (Google, GitHub, Mercado Pago), JWT RS256/JWKS, CNPJ opcional e aceite legal |
| **[services/core-service/](services/core-service/)** | Kotlin 2.3 + Spring Boot 4.1 (Maven) | `8082` | Lojas, catálogo, estoque, pedidos, 13 templates JSONB do Maker, planos, OAuth/pagamentos Mercado Pago e assinaturas Asaas |
| **[services/integration-hub/](services/integration-hub/)** | NestJS 12 + TypeScript + BullMQ | `3001` | Mercado Pago (Checkout Pro + OAuth + webhooks), Asaas (sandbox), Receita Federal (BrasilAPI CNPJ), upload assinado S3/Sharp e filas (frete/e-mail/WhatsApp ainda em stub) |

---

## 📂 Estrutura do Monorepo

```text
Syndetis_Project_Web/
├── .github/                      # CI (GitHub Actions) e template de PR
├── docs/                         # Documentação: comece por docs/README.md
│   ├── architecture/             # Visão geral, limites do gateway e decisões (adr/)
│   ├── development/              # Ambiente local, loja demo, Kubernetes local
│   ├── integrations/             # Mercado Pago, Receita Federal, OAuth, Asaas
│   ├── deployment/               # AWS + Cloudflare, Neon
│   ├── operations/               # Homologação e validações
│   └── product/                  # Planos e Sessão Maker
├── frontend/                     # SPA React (Maker, vitrine, painel)
├── gateway/                      # API Gateway (Node): rotas, JWT, limites
├── services/
│   ├── auth-service/             # Kotlin: contas, JWT/JWKS, OAuth, CNPJ dos lojistas
│   ├── core-service/             # Kotlin: lojas, catálogo, pedidos, layout do Maker, pagamentos
│   └── integration-hub/          # TypeScript: Mercado Pago, Receita Federal, e-mail, frete, filas
├── packages/
│   └── store-contracts/          # Contratos TypeScript compartilhados da loja
├── libs/                         # Reservado para código Kotlin compartilhado
├── infra/
│   ├── docker/                   # Inicialização dos containers (Postgres)
│   ├── k8s/                      # Manifests Kustomize (base + overlay local)
│   └── neon/                     # Política de branches do Neon
├── scripts/
│   ├── aws/                      # Implantação em EC2
│   ├── ci/                       # Smoke de checkout usado no CI
│   ├── demo-store/               # Seed da loja demo "Casa Brisa"
│   ├── homologation/             # Validação do ambiente de homologação
│   └── kubernetes/               # Laboratório Kubernetes local
├── docker-compose.yml            # Ambiente local completo
├── compose.aws.yml               # Produção em EC2
├── compose.homologation.yml      # Homologação
├── CONTRIBUTING.md               # Branches, commits e PRs
└── AGENTS.md                     # Arquitetura e regras para agentes e pessoas
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos
* [Docker](https://www.docker.com/) e Docker Compose
* [JDK 21](https://adoptium.net/) (para os serviços em Kotlin/Spring Boot)
* [Node.js 22.12+](https://nodejs.org/) (`22.18+` para `packages/store-contracts`)

### 1. Iniciar o ambiente completo

```bash
# Copie .env.example para .env e ajuste as variáveis locais.
docker compose up -d --build
```

Abra `http://localhost:8080`. O gateway entrega a SPA e encaminha as APIs; as portas dos serviços ficam restritas ao host. O pagamento fica desabilitado por padrão no ambiente local.

Para o ambiente publicado em **`https://syndetis.online`** (AWS EC2 + Cloudflare Worker + Neon/RDS), consulte **[docs/deployment/deploy-aws-cloudflare.md](docs/deployment/deploy-aws-cloudflare.md)**; para homologação em servidor próprio com Caddy, consulte **[docs/operations/homologacao.md](docs/operations/homologacao.md)**. A versão integrada está registrada em [`VERSION`](VERSION).

O auth-service mantém sua chave RSA no volume `auth_keys`. O core-service e o integration-hub usam
`http://auth-service:8081/.well-known/jwks.json` dentro da rede Compose.
Para habilitar login social (Google, GitHub e Mercado Pago), consulte
[docs/integrations/oauth-google-github.md](docs/integrations/oauth-google-github.md).

### 2. Desenvolvimento com recarregamento automático (opcional)

```bash
# Terminal 1 - Integration Hub
cd services/integration-hub
npm ci && npm run start:dev

# Terminal 2 - Frontend
cd frontend
npm ci && npm run dev
```

O gateway pode ser executado com `cd gateway && npm ci && npm run dev`. Para esse modo, use os serviços correspondentes no host e configure `PUBLIC_ORIGIN=http://localhost:5173` no gateway e `CORE_CORS_ALLOWED_ORIGINS=http://localhost:5173` no core. Evite executar a versão em container e a versão local do mesmo serviço na mesma porta.

---

## Kubernetes local

O laboratório em [docs/development/kubernetes-local.md](docs/development/kubernetes-local.md) usa o Kubernetes
do Docker Desktop em um namespace próprio, com probes, réplicas, volumes persistentes
e teste de recuperação de pod. Os dados e containers do Compose são preservados.

```powershell
node scripts/kubernetes/local.mjs build
node scripts/kubernetes/local.mjs deploy
node scripts/kubernetes/local.mjs serve
```

O acesso local é `http://127.0.0.1:8086`. O cluster de uma máquina não protege
contra desligamento do computador nem substitui bancos redundantes e backups.

## 🛠️ Padrões e Contribuição

Antes de abrir Pull Requests ou criar branches, leia as diretrizes:
* [Guia de Contribuição e Git Flow](CONTRIBUTING.md)
* [Convenções Técnicas e Arquitetura no AGENTS.md](AGENTS.md)

---

## 📄 Licença

Este projeto é desenvolvido para a disciplina de Integração de Sistemas. Todos os direitos reservados.
