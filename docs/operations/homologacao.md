# Homologação em servidor próprio (Compose + Caddy)

> Para o ambiente publicado em **AWS EC2 + Cloudflare Worker** (`https://syndetis.online`), consulte [AWS e Cloudflare](../deployment/deploy-aws-cloudflare.md). Este guia cobre a homologação em um servidor Linux próprio com Docker Compose + Caddy direto. A versão atual está em [`VERSION`](../../VERSION).

Esta entrega integra gateway, autenticação (local + OAuth2 + CNPJ opcional), painel de lojista, Sessão Maker, vitrine pública, carrinho, endereço, pedidos com código de acompanhamento e Checkout Pro do Mercado Pago (com conexão OAuth por loja — [ADR 0005](../architecture/adr/0005-mercado-pago-por-oauth.md)). A entrega dos produtos é definida pelo vendedor (valor fixo e instruções na loja); frete automático (Correios/Melhor Envio), e-mail e WhatsApp ainda estão em stub.

## Configuração no servidor

Use Docker Engine e Compose 2.24.4 ou superior em um servidor Linux. Aponte o registro DNS A do domínio de homologação para o IPv4 público estável do servidor. Publique somente TCP 80/443; o acesso administrativo deve ter origem restrita.

```sh
cp .env.homologation.example .env.homologation
```

Preencha o arquivo diretamente no servidor, sem enviar segredos ao Git ou ao chat:

- `POSTGRES_PASSWORD`: senha exclusiva de pelo menos 16 caracteres.
- `HOMOLOGATION_SELLER_PASSWORD`: senha exclusiva de pelo menos 12 caracteres. O perfil `homologation` cria esse lojista somente se o e-mail não existir; não promove contas existentes nem redefine senhas a cada reinício.
- `PAYMENTS_INTERNAL_TOKEN`: segredo aleatório de pelo menos 32 caracteres, compartilhado somente por `core-service` e `integration-hub`.
- `TAX_ID_INTERNAL_TOKEN`: segredo aleatório de pelo menos 32 caracteres, compartilhado somente por `auth-service` e `integration-hub` (consulta de CNPJ).
- `DOCUMENT_HASH_KEY`: chave HMAC exclusiva para hash de CNPJ dos lojistas (não altere depois de definir).
- `PAYMENT_TOKEN_KEY`: chave exclusiva para criptografia AES-256-GCM dos tokens OAuth do Mercado Pago das lojas.
- `MP_ACCESS_TOKEN`: credencial da aplicação do **vendedor de teste** Mercado Pago (fallback quando a loja não conectou OAuth próprio). O comprador deve ser outra conta de teste.
- `MP_WEBHOOK_SECRET`: assinatura secreta obtida na configuração de Webhooks da aplicação.

Um segredo aleatório pode ser gerado localmente com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` e colocado no arquivo de ambiente. Nunca reutilize a senha do banco nem valores `local-only-*`.

Mantenha `MP_SANDBOX=true`, `AUTH_SPRING_PROFILES_ACTIVE=homologation`, `PUBLIC_ORIGIN=https://<seu-dominio>` e o mesmo valor em `JWT_ISSUER`.

```sh
node --env-file=.env.homologation scripts/homologation/validate.mjs
docker compose --env-file .env.homologation -f docker-compose.yml -f compose.homologation.yml config --quiet
docker compose --env-file .env.homologation -f docker-compose.yml -f compose.homologation.yml up -d --build
```

O primeiro comando requer Node 22+. O Caddy obtém e renova o certificado HTTPS automaticamente após o DNS apontar para o servidor. PostgreSQL, Redis e as APIs internas não publicam portas nessa composição.

Use sempre os mesmos arquivos, diretório e `COMPOSE_PROJECT_NAME` para preservar os volumes. Faça backup do PostgreSQL e do volume de chaves RSA (`auth_keys`) antes de atualizar uma instalação com dados. Redis usa AOF para preservar filas após reinício.

## Mercado Pago

Configure o tópico **payment** em Webhooks apontando para:

```text
https://<seu-dominio>/api/payments/webhooks/mercadopago
```

- **OAuth por loja:** cada lojista conecta a própria conta em *Painel → Recebimentos → Conectar Mercado Pago* (`MP_CLIENT_ID` / `MP_CLIENT_SECRET`), recebendo o valor das vendas diretamente em sua conta ([docs/integrations/mercado-pago.md](../integrations/mercado-pago.md)).
- **Confirmação server-side:** o hub valida `x-signature`, `x-request-id`, `data.id` e timestamp, enfileira a notificação e consulta o pagamento na API do Mercado Pago. O core confere pedido, total, moeda e `live_mode` antes de baixar estoque e marcar `PAID`. Retornos do navegador como `collection_status=approved` nunca confirmam pagamentos.
- **Sincronização manual:** em ambiente de testes, o botão **Atualizar situação** na página do pedido dispara a consulta server-side ao Mercado Pago (também disparada ao retornar com `payment_id`).
- **Expiração e conciliação:** preferências expiram junto com a reserva de estoque (30 min). Aprovações tardias, valores divergentes e pagamentos duplicados deixam o pedido sinalizado para revisão do lojista. Como o dinheiro vai direto para a conta do lojista, estornos financeiros são realizados pelo lojista no próprio Mercado Pago.

Referências oficiais: [preferências](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/create-preference/post), [notificações](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications), [compras de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/integration-test/test-purchases).

## Jornada de aceitação

1. Entre com o lojista configurado no ambiente (ou cadastre um novo lojista em `/#/cadastro`) e abra **Painel**.
2. Crie uma loja na Sessão Maker, defina entrega, cadastre produtos e adicione estoque.
3. Publique a vitrine e compartilhe `/#/lojas/<slug>`.
4. Em outra sessão de navegador, abra a vitrine, monte a sacola e avance no checkout criando ou acessando a conta de comprador.
5. Cadastre endereço e finalize o pedido. Endereço, contato, instruções e frete ficam copiados no pedido.
6. Abra **Pagar com Mercado Pago** e conclua a compra com a conta/cartão de teste.
7. Confirme a transição para **Pagamento confirmado**, confira o código de compra (`XXXX-XXXX`) e valide o acompanhamento sem login em `/#/lojas/<slug>/pedidos`.
8. No painel do vendedor, confirme envio (`SHIPPED`) e entrega (`DELIVERED`). Teste separadamente cancelamento antes do pagamento e expiração da reserva.

A sessão (access token curto + refresh token rotativo) fica no `sessionStorage` da aba; sair revoga a família do refresh token imediatamente. Nenhuma credencial do Mercado Pago é enviada ao navegador.

## Validação automatizada

- `gateway`: `npm ci && npm test` — proxy HTTP, JWKS, tokens inválidos, limites de corpo/taxa e assinatura preservada.
- `frontend`: `npm ci && npm run lint && npm test && npm run build`, depois `npx playwright install chromium && npm run test:e2e`.
- `services/integration-hub`: `npm ci && npm run lint && npm test && npm run test:e2e && npm run build`.
- `services/core-service`: JDK 21 e `./mvnw test` (Testcontainers com PostgreSQL 16).
- `services/auth-service`: JDK 21 e `./mvnw test`.
- `packages/store-contracts`: `npm ci && npm run check && npm run build && npm test`.

O CI também executa `checkout-smoke` (`node scripts/ci/smoke-checkout.mjs`) sobre o Compose completo. Ele **não simula aprovação real do Mercado Pago nem faz cobrança externa**.

## Atualização e reversão

Consulte [`VERSION`](../../VERSION) e o commit da instalação antes de atualizar. Não faça deploy de alterações locais sem commit. As migrations Flyway (`V1`–`V6` no auth, `V1`–`V12` no core) são imutáveis e aditivas. Uma reversão do código deve sempre ser testada com backup restaurado antes de operar sobre dados reais.
