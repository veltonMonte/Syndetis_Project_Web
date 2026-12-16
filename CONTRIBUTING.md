# 🚀 Guia de Contribuição e Padrões de Desenvolvimento

Este documento descreve os padrões de branches, commits e Pull Requests usados no repositório **Syndetis**.

---

## 🌳 Estrutura de Branches

- **`main`**: Branch estável/de publicação. **Protegida** contra pushes diretos.
- **`dev`**: Branch principal de integração. Quase todos os PRs de feature, correção e documentação entram primeiro em `dev` e depois seguem para `main`.
- **Feature branches**: criadas a partir de `dev`.
  - Padrão: `feat/<nome-da-feature>` (ex.: `feat/midia-upload-imagens`, `feat/login-mercado-pago`)
- **Bugfix branches**: criadas a partir de `dev` (ou `main` para hotfix urgente).
  - Padrão: `fix/<nome-do-bug>` (ex.: `fix/security-payments-hardening`)
- **Estilo / Chore / Docs / Refactor**:
  - `style/<descricao>` (ex.: `style/maker-intuitivo`)
  - `chore/<descricao>` (ex.: `chore/release-0.3.0`)
  - `docs/<descricao>` (ex.: `docs/organizar-docs-github`)
  - `refactor/<descricao>` (ex.: `refactor/monorepo-architecture`)

---

## 📝 Padrão de Commits (Conventional Commits)

Use mensagens claras no formato:
`<tipo>(<escopo opcional>): <descrição curta no imperativo>`

### Tipos comuns
- `feat`: nova funcionalidade
- `fix`: correção de bug
- `refactor`: refatoração sem alteração de comportamento
- `perf`: melhoria de performance
- `docs`: alterações na documentação
- `style`: ajustes visuais/formatação que não alteram regra de negócio
- `test`: adição ou ajuste de testes
- `chore`: dependências, builds, releases e configs
- `ci`: alterações no pipeline de CI/CD

### Exemplos
- `feat(auth): login social com Mercado Pago`
- `fix(core): serializa refresh OAuth do Mercado Pago`
- `docs(readme): atualiza stack e fluxos de homologação`
- `ci: executa testes unitários e legais do frontend`

---

## 🔄 Fluxo de Trabalho (Pull Requests)

1. **Atualize a `dev` local**:
   ```bash
   git checkout dev
   git pull origin dev
   ```
2. **Crie sua branch de trabalho**:
   ```bash
   git checkout -b feat/minha-nova-funcionalidade
   ```
3. **Desenvolva e valide localmente** (conforme os módulos alterados):
   - **`auth-service` / `core-service` (JDK 21):** `./mvnw test` (`.\mvnw.cmd test` no Windows; Testcontainers requer Docker).
   - **`integration-hub` (Node 22.12+):** `npm run lint && npm test && npm run test:e2e && npm run build`.
   - **`gateway` (Node 22.12+):** `npm test`.
   - **`frontend` (Node 22.12+):** `npm run lint && npm test && npm run build` (e `npm run test:e2e` com Playwright).
   - **`packages/store-contracts` (Node 22.18+):** `npm run check && npm run build && npm test`.
4. **Envie a branch para o GitHub**:
   ```bash
   git push -u origin feat/minha-nova-funcionalidade
   ```
5. **Abra um Pull Request apontando para `dev`**:
   - Preencha o template em `.github/pull_request_template.md`.
   - Aguarde todos os jobs do CI passarem.
   - Revise o diff para garantir que nenhum segredo, log temporário ou arquivo local entrou no commit.
6. **Merge**:
   - Após o merge, a branch remota é removida automaticamente pelo GitHub (`deleteBranchOnMerge` ativado).
   - Para publicar em `main`, abra PR de `dev` → `main` atualizando `VERSION` quando aplicável.
