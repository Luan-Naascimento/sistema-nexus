# 0001. Stack do Sistema Nexus

Data: 21/12/2026. Situação: aceita.

## Contexto

O Sistema Nexus é o painel administrativo de academias (donos e gerentes). Precisa de login seguro, vários módulos (alunos, financeiro, acessos, comercial, produtos) e de poder atender mais de uma academia. O desenvolvedor já conhece React e quer uma base moderna, tipada e fácil de manter.

## Decisão

- **Monorepo** com pnpm e Turborepo: `apps/web`, `apps/api` e `packages/shared`. O pacote compartilhado guarda o que o front e a API precisam combinar (formato de e-mail, códigos de erro) e é exportado como código-fonte TypeScript.
- **Front:** React 19, TypeScript estrito, Vite, Tailwind 4 com os tokens do Figma, componentes de base escritos à mão sobre o Radix (acessibilidade pronta), TanStack Router e Query, React Hook Form com Zod. As rotas são declaradas em código (poucas rotas, sem geração de arquivos); a troca para rotas por arquivo fica aberta se o número de telas crescer.
- **API:** Node, Fastify 5, Zod, PostgreSQL com Drizzle ORM, Redis para limites de tentativa. Build com tsdown.
- **Autenticação própria**, sem Better Auth nem Supabase (ver 0002).
- **Qualidade:** Biome (formatação e lint), Vitest, Testing Library, axe-core, GitHub Actions e Dependabot. Nos testes da API o banco é o PGlite (Postgres de verdade em memória).

## Consequências

- Um comando valida tudo (`pnpm check`).
- Escrever a autenticação dá mais trabalho e mais responsabilidade, em troca de controle total sobre sessões, limites e auditoria.
- O Motion (animações) e o Playwright (testes de ponta a ponta) entram quando houver telas que os justifiquem.
