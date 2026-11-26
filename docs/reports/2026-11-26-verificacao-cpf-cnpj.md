# Verificação de CPF e CNPJ dos lojistas — 26/11/2026

Base: `main` em `bcd1362` (inclui todo o `dev`). Pergunta: a verificação de CPF e CNPJ funciona, sabendo que
**o lojista não é obrigado a ter CNPJ**? Regra e fluxo em [Receita Federal](../integrations/receita-federal.md)
e no [ADR 0004](../architecture/adr/0004-documento-do-lojista-na-receita.md).

## Resumo

- **O código está correto e não exige CNPJ.** O cadastro aceita CPF (com a data de nascimento) ou CNPJ em todas
  as camadas: formulário, auth-service e integration-hub.
- **Não foi possível confirmar o funcionamento em produção.** Os testes simulam BrasilAPI e SERPRO, e o
  ambiente desta verificação não tinha acesso de rede a `syndetis.online`, `brasilapi.com.br` nem à SERPRO.
- **Risco principal:** sem as credenciais da SERPRO no servidor, o CPF nunca é aceito, e o CNPJ passa a ser
  obrigatório na prática.

## Testes executados

| Parte | Comando | Resultado |
|---|---|---|
| integration-hub | `npx vitest run` | 88 de 88 aprovados (13 arquivos, inclui `receita.spec.ts`) |
| auth-service | `mvn test -Dtest=MerchantDocumentServiceTest` | 6 de 6 aprovados |
| frontend, navegador | `npx playwright test e2e/merchant-document.spec.ts` | 3 de 3 aprovados |
| frontend, unitários | `npm test` | Todos aprovados |

Não executados: testes de integração do auth-service com Testcontainers (Docker indisponível) e qualquer chamada
real à BrasilAPI, à SERPRO ou a `https://syndetis.online` (bloqueadas pela rede do ambiente).

O Chromium do ambiente era de outra versão que o `@playwright/test` do projeto; os testes de navegador rodaram
com `launchOptions.executablePath` apontando para o navegador instalado, sem alterar o `playwright.config.ts`.

## O que os testes confirmam

- CPF e CNPJ são conferidos pelos dígitos verificadores no navegador e de novo no integration-hub.
- Um CNPJ completo é consultado na hora e mostra razão social, situação e MEI. O CPF só é consultado ao criar a
  conta, por ser dado pessoal e porque cada consulta à SERPRO é cobrada.
- Sem resposta da Receita, a conta não é criada (falha fechada).
- O mesmo documento não abre duas contas (HMAC em `document_hash`, com índice único).
- O CPF é guardado só mascarado (`***.428.201-**`) e como HMAC.

## Riscos encontrados

### 1. Sem SERPRO configurada, só CNPJ funciona

**Fato.** Em `scripts/aws/render-env.sh`, as variáveis `SERPRO_*` são opcionais, e
[AWS e Cloudflare](../deployment/deploy-aws-cloudflare.md) diz: "sem eles, só CNPJ é aceito". A regra "CNPJ não é
obrigatório" depende da configuração do servidor, não do código.

**Não verificado.** Se `SERPRO_ACCESS_TOKEN` ou `SERPRO_CONSUMER_KEY`/`SERPRO_CONSUMER_SECRET` estão preenchidos
no segredo `syndetis/homologation`.

### 2. A mensagem de erro manda tentar de novo quando isso nunca vai funcionar

**Fato.** Sem SERPRO, o integration-hub responde `503` com "A verificação de CPF ainda não está configurada. Use
um CNPJ ou tente mais tarde." O `IntegrationHubTaxIdVerifier` do auth-service trata todo `5xx` como
`DocumentCheckUnavailableException`, e o lojista vê "Não conseguimos consultar a Receita Federal agora. Nada foi
salvo; tente de novo em alguns minutos." A informação de que só CNPJ é aceito se perde.

**Correção sugerida.** O hub responder um código próprio para "CPF não configurado" (por exemplo, `501` ou um campo
`code`) e o auth-service mostrar "No momento, aceitamos apenas CNPJ" nesse caso.

### 3. O ambiente de demonstração da SERPRO só aceita CPFs de teste

**Fato.** `SERPRO_CPF_URL` aponta por padrão para `consulta-cpf-df-trial`, que só conhece os CPFs da documentação
da SERPRO (por exemplo, 404.428.201-35, nascido em 14/11/1970).

**Inferência, não confirmada.** Um CPF real nesse ambiente deve receber `404`, que o sistema mostra como "Não
encontramos este CPF com essa data de nascimento na Receita Federal". O lojista seria recusado como se tivesse
digitado errado.

## Decisão em aberto

Enquanto não houver contrato com a SERPRO, há duas saídas:

1. **Manter a regra do ADR 0004** (conta só com documento confirmado) e deixar claro na tela que, por enquanto,
   apenas CNPJ é aceito. Corrige os riscos 2 e 3 sem mudar a decisão.
2. **Aceitar CPF só pelos dígitos verificadores**, com a conta marcada como "verificação pendente" até a consulta
   real. Isso muda a decisão do ADR 0004 e precisa de um ADR novo.

## Para fechar esta verificação

- Confirmar quais variáveis `SERPRO_*` estão no segredo `syndetis/homologation`.
- Testar ao vivo `POST https://syndetis.online/api/integrations/tax-ids/lookup` com um CNPJ público.
- Fazer um cadastro com o CPF de teste da SERPRO em homologação, para ver se o caminho do CPF funciona de ponta
  a ponta.
