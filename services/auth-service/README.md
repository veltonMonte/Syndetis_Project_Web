# auth-service

Kotlin + Spring Boot. Contas, login, tokens e identidade dos lojistas. Porta local 8081, banco `syndetis_auth`.

## Responsabilidades

- Cadastro de compradores (`/api/auth/register`) e de lojistas (`/api/auth/register/seller`, com CNPJ
  opcional; um CNPJ ativo confirmado na Receita Federal dá o selo Verificado Syndetis).
- Login com e-mail e senha (BCrypt) e login social OAuth2 com Google, GitHub e Mercado Pago
  (perfis `oauth-google`, `oauth-github`, `oauth-mercadopago`).
- Access token JWT RS256 curto e refresh token opaco, rotacionado a cada uso; chave pública em
  `/.well-known/jwks.json`.
- Cadastro do CNPJ depois da conta criada (`/api/auth/me/document`), pelo painel.
- Aceite dos Termos de Uso e da Política de Privacidade, com versão e data (`legal_acceptances`, migração V6):
  obrigatório no cadastro de lojista; `GET /api/auth/legal` dá as versões em vigor e `GET|POST /api/auth/me/legal`
  consulta e registra o aceite de quem entrou por login social. Ver [documentos legais](../../docs/legal/README.md).

## Executar

```bash
./mvnw spring-boot:run
```

```bash
./mvnw test
```

Os testes de integração usam Testcontainers e precisam do Docker; sem ele, são pulados.

## Documentação

- [Login com Google e GitHub](../../docs/integrations/oauth-google-github.md)
- [Receita Federal: CNPJ e MEI](../../docs/integrations/receita-federal.md)
- [ADR 0001: JWT validado localmente](../../docs/architecture/adr/0001-jwt-validado-localmente.md)

## Estrutura

Segue o padrão dos serviços Kotlin descrito no [AGENTS.md](../../AGENTS.md): `config/`, `controller/`,
`service/`, `repository/`, `model/{entity,dto,enum}/`, `security/`, `exception/` e, para a regra de documentos
dos lojistas, `document/`. Migrations Flyway em `src/main/resources/db/migration/`.
