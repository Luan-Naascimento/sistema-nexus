# Fase 0: Fundações do Sistema Nexus — Plano de Implementação

> **Para quem executa:** execução nativa (uma sessão só). Os passos usam caixas `- [ ]` para acompanhar.

**Objetivo:** deixar o repositório pronto para a fase 1 (login): monorepo, API mínima, front mínimo com os tokens do Figma e os componentes base, infraestrutura local e CI. Tudo verde com um comando.

**Arquitetura:** monorepo pnpm + Turborepo com `apps/api` (Fastify 5), `apps/web` (React 19 + Vite) e `packages/shared` (schemas Zod e códigos de erro, exportado como código-fonte). Front e API no mesmo domínio em produção (`/api`); em desenvolvimento o Vite faz proxy de `/api` para a API.

**Stack:** Node 22+, TypeScript (strict), pnpm, Turborepo, Biome, Vitest, Testing Library, axe-core, Fastify 5, Zod 4, Drizzle ORM (node-postgres; PGlite nos testes), Pino, React 19, Vite, Tailwind 4, TanStack Router e Query, Radix, class-variance-authority.

**Spec:** `claude/plano-sistema-login.md` (Projeto crm-academia no claude.ai) e as telas na página Login do Figma `wyr8XDw8xqCVYyOPRxQvDB`.

## Restrições globais

- TypeScript `strict`, sem `any` (Biome bloqueia). ESM em todo lugar.
- Textos de interface em português do Brasil, frases em caixa normal (sem tudo em maiúsculas).
- Fonte IBM Plex Sans; azul `#1257C7`; tinta `#101C33`; raio 10 em campos e botões; altura 50 em campos e botões.
- Nenhuma chave ou segredo no front. Segredos só por variável de ambiente, validadas ao subir.
- Mensagens de erro da API seguem sempre `{ error: { code, message, requestId } }`.
- Cada tarefa termina com commit.

## Foco da revisão

- `SESSION_SECRET` curto ou ausente em produção: a API recusa subir (teste de `loadEnv`).
- E-mail com maiúsculas, espaços e caracteres de largura total: normaliza para a mesma forma (teste de `normalizeEmail`).
- Erro interno não pode vazar stack trace na resposta (teste do manipulador de erros).
- Cabeçalhos de segurança presentes também em 404 e em erros (teste de cabeçalhos).
- Campo com erro precisa ser anunciado por leitor de tela (`aria-invalid`, `aria-describedby`, teste com axe).

---

### Tarefa 1: Base do monorepo

**Arquivos:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `biome.json`, `.gitignore`, `.editorconfig`, `.nvmrc`, `.npmrc`.

**Produz:** scripts da raiz `lint`, `typecheck`, `test`, `build`, `check` (todos em sequência) usados pelas outras tarefas e pelo CI.

- [ ] Criar os arquivos e rodar `pnpm install`. Esperado: instala sem erro.
- [ ] Rodar `pnpm lint`. Esperado: passa (nenhum arquivo ainda ou só configuração).
- [ ] Commit `chore: base do monorepo`.

### Tarefa 2: Pacote compartilhado

**Arquivos:** `packages/shared/{package.json,tsconfig.json,vitest.config.ts,src/index.ts,src/email.ts,src/errors.ts}` e testes `src/email.test.ts`, `src/errors.test.ts`.

**Produz:**

- `normalizeEmail(input: string): string` (trim, NFKC, minúsculas)
- `emailSchema` (Zod: normaliza, valida formato, no máximo 254 caracteres)
- `ERROR_CODES` (`VALIDATION_FAILED`, `INVALID_CREDENTIALS`, `RATE_LIMITED`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `INTERNAL`), tipo `ErrorCode`
- `apiErrorSchema` e tipo `ApiError` (`{ error: { code, message, requestId? } }`)

- [ ] Testes: `normalizeEmail('  ANA@Exemplo.COM.br ')` devolve `ana@exemplo.com.br`; `normalizeEmail('ａｎａ@exemplo.com')` (largura total) devolve `ana@exemplo.com`; `emailSchema` rejeita `ana@` e `''` e aceita `ana@exemplo.com.br`; `apiErrorSchema` aceita um erro válido e rejeita código desconhecido.
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Commit `feat(shared): e-mail e erros padronizados`.

### Tarefa 3: API mínima

**Arquivos:** `apps/api/{package.json,tsconfig.json,vitest.config.ts,tsdown.config.ts,drizzle.config.ts}`, `src/config/env.ts`, `src/app.ts`, `src/server.ts`, `src/plugins/{security,errors}.ts`, `src/modules/health/routes.ts`, `src/db/{client,ping}.ts`, `src/test/test-db.ts` e testes ao lado de cada módulo.

**Consome:** `ERROR_CODES`, `ApiError` do pacote shared.

**Produz:**

- `loadEnv(source: Record<string, string | undefined>): Env` (lança erro listando as variáveis inválidas)
- `buildApp(opts: { env: Env; db?: Database }): Promise<FastifyInstance>`
- `createDb(url: string): { db: Database; close(): Promise<void> }` e `createTestDb(): Promise<{ db: Database; close(): Promise<void> }>` (PGlite)
- `GET /api/health` → `200 { status: 'ok' }`; `GET /api/ready` → `200 { status: 'ready' }` se o banco responde, `503 SERVICE_UNAVAILABLE` (novo código em `ERROR_CODES`) com erro padronizado se não

- [ ] Testes de `loadEnv`: em `production` sem `SESSION_SECRET` falha citando a variável; `SESSION_SECRET` com menos de 32 caracteres falha; em `test` usa padrões; `PORT` vira número.
- [ ] Testes de rota (`app.inject`): `/api/health` 200; rota inexistente devolve 404 no formato padrão com `requestId`; erro lançado dentro de uma rota devolve 500 com mensagem genérica e sem a palavra `stack`; respostas 200, 404 e 500 trazem `x-content-type-options: nosniff` e `content-security-policy`; `/api/ready` 200 com PGlite e 503 com banco que falha.
- [ ] Rodar e ver falhar; implementar (Fastify, helmet, id de requisição próprio, Pino; cookies ficam para a fase 1); rodar e ver passar.
- [ ] `pnpm --filter @nexus/api build` gera `dist/server.mjs` e `node dist/server.mjs` responde em `/api/health`.
- [ ] Commit `feat(api): servidor, ambiente validado, saúde e erros padronizados`.

### Tarefa 4: Front mínimo com tokens e componentes base

**Arquivos:** `apps/web/{package.json,tsconfig.json,vite.config.ts,index.html}`, `src/main.tsx`, `src/styles/index.css` (tokens do Figma), `src/lib/cn.ts`, `src/test/{setup.ts,a11y.ts}`, `src/components/ui/{button,text-field,checkbox}.tsx`, `src/components/brand/logo.tsx`, `src/features/auth/layout/auth-layout.tsx`, `src/app/{router,providers}.tsx`, `src/routes/{home,gallery}.tsx` e testes ao lado.

**Produz:**

- `Button({ variant: 'primary' | 'secondary', loading?: boolean, ...props })`
- `TextField({ label: string, error?: string, hint?: string, leading?: ReactNode, trailing?: ReactNode, ...inputProps })` (ligação `label`/`input`, `aria-invalid`, `aria-describedby`)
- `Checkbox({ label: string, ...props })`
- `Logo({ tone: 'light' | 'dark' })`
- `AuthLayout({ children })` (painel de marca à esquerda no desktop, cabeçalho azul-tinta no celular, links no topo, "Ambiente seguro" no rodapé)
- Rota `/componentes` (galeria só em desenvolvimento) e `/` (página provisória)

- [ ] Testes: `Button` com `loading` fica desabilitado e com `aria-busy`; `TextField` associa rótulo ao campo, e com `error` marca `aria-invalid="true"` e liga a mensagem por `aria-describedby`, sem violações no axe; `Checkbox` alterna ao clicar; `AuthLayout` renderiza uma região principal (`main`) e o texto "Ambiente seguro".
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] `pnpm --filter @nexus/web build` passa; capturar a galeria com o Chrome e comparar com o Figma (altura 50, raio 10, foco azul com anel, erro vermelho).
- [ ] Commit `feat(web): tokens do Figma, componentes base e layout de autenticação`.

### Tarefa 5: Infraestrutura, CI e documentação

**Arquivos:** `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `README.md`, `docs/adr/0001-stack.md`, `0002-sessoes-no-servidor.md`, `0003-multi-academia.md`.

- [ ] `docker-compose.yml` com Postgres, Redis e Mailpit (portas e volumes nomeados); validar o YAML.
- [ ] CI: instala com `--frozen-lockfile`, roda `lint`, `typecheck`, `test`, `build`; validar o YAML. (Postgres e Redis como serviços entram na fase 1, quando houver teste que precise deles: hoje o banco dos testes é o PGlite.)
- [ ] Rodar `pnpm check` na raiz. Esperado: tudo verde.
- [ ] Commit `chore: infraestrutura local, CI e documentação`.
