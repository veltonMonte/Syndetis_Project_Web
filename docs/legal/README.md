# Documentos legais

Versão em vigor: **2026-12-02**, publicada por decisão do responsável pelo projeto **sem revisão de um advogado**.
Os textos foram escritos a partir do que o código faz hoje e descrevem a Syndetis como ela é: um projeto acadêmico
em fase de testes, sem CNPJ nem endereço comercial, sem cobrança e com pagamentos só no ambiente de testes do
Mercado Pago. Quando isso mudar, os textos precisam mudar antes (veja "O que obriga uma versão nova").

Os textos ficam em `frontend/src/legal/`, em Markdown. O app os lê de lá, então a página pública e o arquivo
revisado são o mesmo.

| Texto | Arquivo | Página |
|---|---|---|
| Termos de Uso (lojista), com o acordo de tratamento de dados (Syndetis operadora) | [termos-de-uso.md](../../frontend/src/legal/termos-de-uso.md) | `#/legal/termos-de-uso` |
| Política de Privacidade (LGPD: controladora e operadora) | [privacidade.md](../../frontend/src/legal/privacidade.md) | `#/legal/privacidade` |
| Política de Cookies | [cookies.md](../../frontend/src/legal/cookies.md) | `#/legal/cookies` |
| Planos e assinatura (nada é cobrado na fase de testes) | [assinatura.md](../../frontend/src/legal/assinatura.md) | `#/legal/assinatura` |
| Modelo de termos e política para as lojas (Decreto nº 7.962/2013) | [modelo-para-lojas.md](../../frontend/src/legal/modelo-para-lojas.md) | `#/legal/modelo-para-lojas` |

`#/legal` lista todos. O rodapé tem os links e a identificação (`SYNDETIS_COMPANY` em
`frontend/src/lib/legal-versions.ts`), o cadastro tem a caixa de aceite, a página de planos aponta para as regras da
assinatura e o checkout aponta para a Política de Privacidade.

A regra de documento descrita é a dos ADRs [0006](../architecture/adr/0006-lojista-somente-cnpj.md) e
[0007](../architecture/adr/0007-selo-verificado-syndetis.md): nenhum CPF; CNPJ opcional, que, ativo na Receita Federal,
dá o selo "Verificado Syndetis" (Termos, seção 4).

### Histórico de versões

| Versão | O que mudou |
|---|---|
| 2026-12-02 | Login social com Mercado Pago. Termos, seção 3: o primeiro acesso com Mercado Pago também pede o aceite; seção 8: entrar com o Mercado Pago não conecta os recebimentos. Política, seções 2 e 4: o identificador da conta Mercado Pago entre os dados do login social e o Mercado Pago (login) na lista de fornecedores, com identificador, nome e e-mail. Cookies: `SESSION`, a intenção de aceite e os cookies do Mercado Pago também no login. "Planos e assinatura" e o modelo para lojas só trocam a data. |
| 2026-12-01 | Termos, seção 4: sai o CPF, o CNPJ fica opcional e entra o selo "Verificado Syndetis". Política, seção 2: sai a consulta do CPF na SERPRO (e a SERPRO da lista de fornecedores); o CPF mascarado das contas antigas aparece como dado sem uso, aguardando eliminação. |
| 2026-11-26 | Primeira versão publicada (CPF ou CNPJ obrigatório, ADR 0004). |

## Como o aceite é registrado

- **Cadastro com e-mail e senha.** A caixa "Li e aceito os Termos de Uso… e estou ciente da Política de Privacidade"
  é obrigatória. O formulário envia `acceptedTermsVersion` e `acceptedPrivacyVersion` para
  `POST /api/auth/register/seller`. O auth-service recusa o cadastro sem elas (400) ou com uma versão que não está em
  vigor (409), antes de consultar a Receita Federal, e grava o aceite na mesma transação que cria a conta.
- **Google, GitHub ou Mercado Pago.** Quem marca a caixa na página de cadastro e escolhe o login social tem o aceite gravado ao
  voltar (a intenção fica no `sessionStorage` da aba). Quem entra direto pela página de login vê a tela
  "Antes de começar" e só chega ao painel depois de aceitar (`POST /api/auth/me/legal`).
- **Versão nova.** Trocar as versões faz todo lojista ver a tela "Os Termos de Uso mudaram" no próximo acesso.
- **O que é guardado.** Tabela `legal_acceptances` do auth-service (migração `V6__legal_acceptances.sql`): conta,
  versão dos Termos, versão da Política, origem (`SIGNUP` ou `IN_APP`) e data e hora. Uma linha por aceite; aceitar de
  novo a mesma versão não duplica. Não guardamos IP nem navegador (minimização).
- **Cookies.** O site só usa cookies e armazenamento local necessários, então não há banner de consentimento. A
  decisão e o que muda se isso deixar de ser verdade estão no [ADR 0008](../architecture/adr/0008-aceite-dos-termos-e-cookies.md).

### Publicar uma versão nova

1. Edite o texto em `frontend/src/legal/` e troque a data da linha "Versão AAAA-MM-DD".
2. Troque a mesma data em `LEGAL_VERSIONS` (`frontend/src/lib/legal-versions.ts`) e em `auth.legal.*`
   (`services/auth-service/src/main/resources/application.properties`). O teste `npm run test:legal` falha se as
   três não baterem.
3. Avise os lojistas com a antecedência que os Termos prometem: 15 dias (seção 14).
4. Deixe todos os textos sem `[PREENCHER]` e sem aviso de rascunho: `npm run test:legal` também confere isso.

## Compromissos que os textos assumem

Escolhidos nesta versão; mudar qualquer um exige uma versão nova dos textos.

| Compromisso | Onde |
|---|---|
| Contato único `contato@syndetis.online` para atendimento, segurança, denúncias e privacidade | Todos os textos |
| Resposta a pedidos de titulares em até 15 dias | Privacidade, seção 7 |
| Aviso de incidente ao lojista em até 48 horas | Termos, seção 10 |
| Eliminação dos dados em até 30 dias depois do encerramento da conta ou da loja | Termos, seções 10 e 13; Privacidade, seção 6 |
| Encerramento da conta por e-mail, atendido em até 15 dias | Termos, seção 13 |
| Aviso de 15 dias antes de mudar os Termos ou os suboperadores | Termos, seções 10 e 14 |
| Aviso de 30 dias antes de começar a cobrar | Planos e assinatura, seção 1 |
| Foro do domicílio do lojista | Termos, seção 15 |
| Sem comissão sobre vendas | Termos, seção 8 |

## O que obriga uma versão nova

- **Antes de publicar:** criar a caixa `contato@syndetis.online` (por exemplo, com o Email Routing da Cloudflare,
  onde o domínio já está). Sem ela, os pedidos dos titulares se perdem.
- Abrir uma empresa (CNPJ e endereço): atualizar `SYNDETIS_COMPANY` e a seção 1 dos Termos e da Política.
- Começar a cobrar a assinatura ou sair do sandbox do Mercado Pago: reescrever "Planos e assinatura" (preço,
  pagamento, cancelamento, reembolso, CDC art. 49) e avisar com 30 dias.
- Ligar um provedor de e-mail, WhatsApp ou IA, ou um frete real: incluir o fornecedor na Política de Privacidade.

## Limites conhecidos

- Nenhum advogado revisou os textos. Pontos que um advogado olharia primeiro: a identificação do controlador só como
  "Projeto Syndetis" (LGPD, art. 9º), a falta de CNPJ e endereço (Decreto nº 7.962/2013, art. 2º) e a base da
  transferência internacional (LGPD, art. 33).
- O registro de aceite é apagado junto com a conta (`ON DELETE CASCADE`), então não serve de prova depois disso.
- O app ainda não mostra os dados do vendedor nem os termos de cada loja na vitrine: o lojista não tem onde colar o
  modelo para lojas.
- Compradores que criam conta no checkout (`/api/auth/register`) não marcam aceite: eles compram sob os termos da loja.
