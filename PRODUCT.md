# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Lojistas que querem autonomia para criar, personalizar e administrar a própria loja virtual sem depender de código ou de novos deploys. Como público secundário, os consumidores finais que navegam pelas vitrines públicas, montam a sacola e concluem pedidos (como convidados ou autenticados).

## Product Purpose

Permitir que lojistas construam, publiquem e operem lojas virtuais próprias em um único ecossistema — da composição visual da vitrine (Sessão Maker) à gestão diária de catálogo, estoque, pedidos, pagamentos e envio. O produto está em preparação para lançamento comercial.

## Positioning

A **Sessão Maker** permite customização visual modular com liberdade de posicionamento e identidade própria: as escolhas da loja são serializadas em JSON versionado (`JSONB` no PostgreSQL) e renderizadas dinamicamente pelo frontend, sem código gerado nem necessidade de novo deploy a cada alteração.

## Operating Context

- Aplicação web única (SPA em React + TypeScript + Vite no diretório `frontend/`) atendendo tanto a área institucional e o painel administrativo/Maker do lojista quanto a vitrine pública e o checkout das lojas (`/lojas/:slug`, `/pedidos/:orderId`).
- Backend em microsserviços desacoplados atrás de um API Gateway (validação local de JWT RS256 via JWKS): `auth-service` (contas, OAuth2 Google/GitHub, verificação opcional de CNPJ e aceite versionado de documentos legais), `core-service` (lojas, catálogo, estoque, pedidos, layouts JSONB, planos e pagamentos via Mercado Pago OAuth) e `integration-hub` (Mercado Pago, Receita Federal, e-mail, frete e filas).
- Uso recorrente em computador (edição na Sessão Maker e gestão do painel) e celular (vitrine pública, compras e acompanhamento pelo lojista).
- Idioma do produto: português do Brasil (pt-BR). Moeda: BRL (R$).

## Capabilities and Constraints

- **Planos confirmados no backend (`services/core-service/src/main/resources/billing/plans.json`):**
  - **Standard (R$ 29/mês):** até 100 produtos ativos; edição de textos, fontes, cores, logo e imagens dentro dos templates aceitos; sem edição estrutural de componentes nem IA.
  - **Maker (R$ 49/mês):** até 500 produtos ativos; mover, remover e configurar componentes na Sessão Maker; cota prevista de 30 requisições diárias de IA por loja (infraestrutura de cota implementada em `AiQuotaService`; provedor de IA e endpoints de geração ainda não integrados).
- **Publicação e assinatura:** uma assinatura por loja, sem teste gratuito; sem período pago vigente, o lojista prepara rascunho mas não publica nem recebe novas compras.
- **Autenticação e confiança:** login local + OAuth2 (Google e GitHub), verificação opcional de CNPJ na Receita Federal com selo "Verificado Syndetis" atribuído pelo servidor, aceite versionado de Termos de Uso e Política de Privacidade.
- **Pagamentos e compras:** integração com Mercado Pago via OAuth por loja e compra sem conta Syndetis (checkout de convidado com acompanhamento por código do pedido).
- **Decisões em aberto:** evolução futura para outros modelos de negócio já previstos na arquitetura (cardápios digitais e bilheterias de eventos) e integração final do provedor de IA para layout e imagens.

## Brand Commitments

- **Nome:** "Syndetis" em texto corrido; na assinatura visual do app, em minúsculas (`syndetis`), conforme `docs/product/marca.md`.
- **Símbolo e conceito:** direção **Bloco livre** — três módulos ligados por pontes (a *syndesis* e os negócios da plataforma) com um quarto módulo deslocado representando a liberdade da Sessão Maker.
- **Regras vinculantes da marca (`docs/product/marca.md`):** não girar, espelhar ou recolocar o bloco livre fixo no grid (ele só encaixa na animação de interação); respeitar a área de proteção (¼ da altura do símbolo) e tamanhos mínimos (20 px para assinatura, 16 px para símbolo isolado); não usar a assinatura colorida sobre fotos movimentadas (usar versão monocromática branca).
- **Movimento da marca:** o trajeto do bloco livre no hover/foco e na navegação móvel é uma decisão de produto registrada em `frontend/DESIGN.md`.
- **Ativos existentes:** componente e estilos em `frontend/src/components/syndetis-logo.tsx` e `syndetis-logo.css`, ícones/favicons em `frontend/public/` e gerador em `frontend/scripts/brand/generate-icons.mjs`.

## Evidence on Hand

- **Produto em preparo para lançamento comercial:** ainda não há clientes pagantes, estudos de caso, números de faturamento ou depoimentos reais disponíveis. **Não fabricar depoimentos, logos de clientes, métricas de uso ou selos de imprensa.**
- **Conteúdo demonstrativo real no repositório:** loja de demonstração "Casa Brisa" (`scripts/demo-store/` e `frontend/public/images/demo/`) e exemplos visuais da galeria de modelos (claramente tratados como demonstração).
- **Documentação real:** `docs/product/planos-e-assinaturas.md`, `docs/product/marca.md`, `docs/legal/` e `frontend/DESIGN.md`.

## Product Principles

- **Liberdade com segurança:** dar ao lojista controle real sobre a aparência e operação da loja sem expor complexidade técnica nem exigir deploy.
- **Verdade antes de enfeite:** refletir sempre o estado real de planos, permissões, estoque e estágio do produto — nunca simular métricas ou recursos indisponíveis como se estivessem ativos.
- **Isolamento entre plataforma e marca do lojista:** a interface do Syndetis orienta a criação e a gestão; na vitrine pública, a identidade da loja do lojista é quem protagoniza.
- **Operação confiável em qualquer tela:** fluxos críticos de venda, gestão e acompanhamento devem funcionar com clareza tanto no desktop quanto no celular.

## Accessibility & Inclusion

- Conformidade alvo: **WCAG 2.2 AA** (contraste mínimo AA em todos os temas, alvos clicáveis adequados em desktop e mobile, navegação por teclado e semântica acessível — conforme `frontend/DESIGN.md` e `docs/product/marca.md`).
- Símbolo e assinatura decorativos usam `aria-hidden` com nome acessível no link pai (`aria-label="Syndetis"`).
