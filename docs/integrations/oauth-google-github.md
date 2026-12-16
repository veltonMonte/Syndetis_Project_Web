# Login social (Google, GitHub e Mercado Pago)

O login social é opcional. Ative `oauth-google`, `oauth-github`, `oauth-mercadopago` ou combinações em
`SPRING_PROFILES_ACTIVE` e configure as credenciais correspondentes:
- Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- GitHub: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- Mercado Pago: `MERCADOPAGO_LOGIN_CLIENT_ID`, `MERCADOPAGO_LOGIN_CLIENT_SECRET` *(aplicação própria de login no painel do Mercado Pago, separada do `MP_CLIENT_ID` usado nos recebimentos das lojas)*

Cadastre os callbacks no console de cada provedor:

- Google: `http://localhost:8081/login/oauth2/code/google`
- GitHub: `http://localhost:8081/login/oauth2/code/github`
- Mercado Pago: `http://localhost:8081/login/oauth2/code/mercadopago`

Em produção/via gateway, use a URL HTTPS pública (`{PUBLIC_ORIGIN}/login/oauth2/code/{provedor}`). O início do fluxo é
`GET /oauth2/authorization/{google|github|mercadopago}`.
Configure `AUTH_OAUTH2_FRONTEND_CALLBACK` com a URL fixa da página do frontend
que receberá o parâmetro `code` (padrão local:
`http://localhost:5173/auth/callback`). Essa página deve enviar o código em
`POST /api/auth/oauth2/exchange` com `{"code":"..."}`; a resposta contém os
mesmos tokens de `/api/auth/login`. O código expira em 60 segundos, é de uso
único e o banco guarda apenas seu hash. O frontend deve evitar registrar a URL
do callback em ferramentas de analytics ou logs e trocar o código imediatamente.

O serviço exige e-mail verificado. Contas locais existentes não são vinculadas
automaticamente à identidade social, pois o e-mail por si só não comprova que
o usuário autorizou a vinculação. A migration V3 cria um índice único para
`LOWER(email)`; se houver e-mails duplicados por diferenças de caixa no banco
atual, resolva essa inconsistência antes de aplicar a migration.

O estado temporário da autorização OAuth é armazenado em sessões JDBC no
PostgreSQL para funcionar entre instâncias. A sessão é invalidada após o
callback; refresh tokens continuam independentes das sessões HTTP.

## O que a tela de login mostra

O frontend consulta `GET /api/auth/providers` (público, via gateway), que lista os logins sociais ativos neste
ambiente, por exemplo `{"oauth":["google"]}`. Só esses botões aparecem; sem nenhum perfil `oauth-*` ativo, a tela
mostra apenas e-mail e senha.

## Contas criadas por login social

Essas contas são de lojista e nascem sem CNPJ confirmado (`doc_verified: false` no token). Elas criam lojas e vendem
normalmente; o CNPJ pode ser cadastrado depois, no painel, para ganhar o selo Verificado Syndetis
([Receita Federal](receita-federal.md)). No primeiro acesso após o login social, o app solicita o aceite dos Termos de
Uso e da Política de Privacidade (`/api/auth/me/legal`).

## Variáveis

`AUTH_SPRING_PROFILES_ACTIVE=oauth-google,oauth-github,oauth-mercadopago` (Compose) ativa os perfis desejados. Credenciais:
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`,
`MERCADOPAGO_LOGIN_CLIENT_ID`, `MERCADOPAGO_LOGIN_CLIENT_SECRET`. Pelo gateway local, os callbacks são
`http://localhost:8080/login/oauth2/code/{google|github|mercadopago}`, e
`AUTH_OAUTH2_FRONTEND_CALLBACK=http://localhost:8080/auth/callback`.
