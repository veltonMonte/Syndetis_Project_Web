# Loja demo "Casa Brisa"

Um script popula uma loja completa pelas APIs públicas, como o frontend faria: conta de lojista, loja, 4 categorias (Casa, Cozinha, Acessórios e Bem-estar), 24 produtos com imagens e estoque, layout do Maker publicado (com elementos em
posição livre) e 17 pedidos em todas as situações, para o painel mostrar vendas, pedidos e estoque.

## Rodar

```bash
docker compose up -d
```

```bash
node scripts/demo-store/seed.mjs
```

Rodar de novo não duplica nada: contas, loja, categorias e produtos são reaproveitados, e pedidos só são criados
numa loja sem pedidos. As imagens dos produtos são SVGs gerados localmente em `frontend/public/images/demo/`
(`node scripts/demo-store/generate-images.mjs` recria).

O layout da Casa Brisa usa elementos em posição livre, que só o plano Maker permite. Com `BILLING_ENABLED=true` no
`.env`, toda loja nova nasce no plano Standard e o `PUT /layout` do seed responde 409. Para a loja demo, rode o
Compose com `BILLING_ENABLED=false` (o modo de prévia local libera a edição estrutural) ou dê à loja uma
assinatura Maker ativa antes de rodar o seed.

## Acesso

- Vitrine: `http://localhost:8080/#/lojas/casa-brisa`
- Painel: entre com `lojista@casabrisa.test`; a senha de demonstração está em `scripts/demo-store/seed.mjs`
  e pode ser trocada com `SEED_SELLER_PASSWORD`.

## Segurança

O script recusa qualquer host que não seja desta máquina. Para um ambiente de teste descartável atrás de
serviços locais (por exemplo a branch `syndetis-neon-test` do Neon), use `SEED_ALLOW_REMOTE=1`. Nunca rode contra
produção.

O CNPJ é opcional. Com `SEED_SELLER_DOCUMENT` (o CNPJ ativo de uma empresa que você pode usar em testes), o lojista
demo confirma o CNPJ e a loja ganha o selo Verificado Syndetis; sem ele, a loja funciona sem selo (veja
[Receita Federal](../integrations/receita-federal.md)). Variáveis: `SEED_BASE_URL`, `SEED_AUTH_URL`, `SEED_CORE_URL`, `SEED_PUBLIC_ORIGIN`,
`SEED_SELLER_EMAIL`, `SEED_SELLER_PASSWORD`, `SEED_SELLER_DOCUMENT`, `SEED_BUYER_EMAIL`, `SEED_BUYER_PASSWORD`.
