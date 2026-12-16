# Documentação da Syndetis

Comece pelo [README da raiz](../README.md) para subir o ambiente. Esta pasta reúne o resto, agrupado pelo
que você quer fazer. Cada serviço também tem o próprio README, ao lado do código.

## Arquitetura

| Documento | Para quê |
|---|---|
| [Visão geral](architecture/visao-geral.md) | Serviços, bancos, fluxo de uma compra e onde cada regra vive |
| [Limites do gateway](architecture/gateway-rate-limits.md) | Quotas por rota e como ajustá-las |
| [Registro de decisões (ADR)](architecture/adr/README.md) | Por que o sistema é como é |

## Desenvolvimento

| Documento | Para quê |
|---|---|
| [Loja demo](development/loja-demo.md) | Popular uma loja completa ("Casa Brisa") para testar e apresentar |
| [Kubernetes local](development/kubernetes-local.md) | Laboratório com Docker Desktop e Kustomize |

## Integrações

| Documento | Para quê |
|---|---|
| [Mercado Pago](integrations/mercado-pago.md) | Pagamentos e conexão da conta do lojista por OAuth |
| [Receita Federal](integrations/receita-federal.md) | CNPJ opcional (MEI aceito) e o selo Verificado Syndetis |
| [Login social (Google, GitHub e Mercado Pago)](integrations/oauth-google-github.md) | Credenciais, callbacks e perfis `oauth-*` do `auth-service` |
| [Assinaturas com Asaas](integrations/assinaturas-asaas.md) | Cobrança das mensalidades das lojas (Sandbox) |
| [Upload de mídia (S3 + Sharp)](../services/integration-hub/src/modules/media/README.md) | Pipeline pré-assinado de imagens das lojas e cota em Redis |

## Implantação

| Documento | Para quê |
|---|---|
| [AWS e Cloudflare](deployment/deploy-aws-cloudflare.md) | Homologação em EC2 atrás da Cloudflare (https://syndetis.online) |
| [Neon Postgres](deployment/neon-postgres.md) | Bancos gerenciados, branches e credenciais |

## Operação

| Documento | Para quê |
|---|---|
| [Homologação](operations/homologacao.md) | Servidor próprio com Compose e Caddy, e a jornada de aceitação |

## Registros de verificação

O que foi testado em uma data, em qual versão, e o que ficou pendente. Não são guias: o comportamento atual está
nos documentos acima.

| Data | Registro |
|---|---|
| 26/11/2026 | [Verificação de CPF e CNPJ dos lojistas](reports/2026-11-26-verificacao-cpf-cnpj.md) |
| 29/10/2026 | [Validação local do gateway e regras de planos](reports/2026-10-29-validacao-local-gateway.md) |
| 26/10/2026 | [Validação da homologação 0.1.0](reports/2026-10-26-validacao-homologacao.md) |

## Arquivo

Documentos substituídos, mantidos só como histórico.

| Documento | Substituído por |
|---|---|
| [Testando o backend na AWS](archive/testando-backend-aws.md) | [AWS e Cloudflare](deployment/deploy-aws-cloudflare.md) |

## Produto

| Documento | Para quê |
|---|---|
| [Produto e princípios](../PRODUCT.md) | Público, posicionamento, capacidades reais e compromissos de marca |
| [Design System (Frontend)](../frontend/DESIGN.md) | Echo UI, Liquid Glass, aparência claro/escuro, movimento e WCAG 2.2 AA |
| [Planos e assinaturas](product/planos-e-assinaturas.md) | O que cada plano libera |
| [Marca Syndetis](product/marca.md) | Símbolo, cores, área de proteção e tamanho mínimo |
| [Sessão Maker: fase 0](product/maker/gerenciamento-fase-0.md) | Contratos de gerenciamento da loja |
| [Sessão Maker: fase 1](product/maker/fase-1.md) | Editor visual, tokens e publicação |
| [Posicionamento livre e novos elementos](product/maker/posicionamento-livre.md) | Arrastar, salvar e o formato no `layout_config` |
| [Modelos de loja](product/maker/modelos-de-loja.md) | A identidade de cada modelo e onde mudá-la |
| [Artes dos modelos Movimento](product/maker/motion-template-assets.md) | Origem e prompts das imagens |

## Jurídico

| Documento | Para quê |
|---|---|
| [Documentos legais](legal/README.md) | Termos, privacidade, cookies, assinatura e modelo para lojas; aceite e compromissos assumidos |

## Convenções desta pasta

- Um documento por assunto, em português, com nome em minúsculas e hífens.
- Links relativos entre documentos; nada de caminhos absolutos da máquina de alguém.
- Decisões que mudam a arquitetura viram um ADR novo em `architecture/adr/`; ADRs antigos não são reescritos,
  e sim substituídos por um novo que diga o que mudou.
- Segredos nunca aparecem em exemplos: use os nomes das variáveis do `.env.example`.
- Registros de teste ou auditoria vão para `reports/`, com o nome começando pela data (`AAAA-MM-DD-assunto.md`),
  e não são atualizados depois: uma nova verificação vira um novo registro.
- Um documento desatualizado vai para `archive/`, com uma nota no topo dizendo o que o substitui.
