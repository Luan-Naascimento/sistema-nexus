# Sistema Nexus

Painel administrativo para academias (donos e gerentes): alunos, financeiro, acessos, comercial e produtos. Esta é a reconstrução do SCA, com login seguro e preparada para mais de uma academia.

> Status: **fase 1 (entrar)**. Login em dois passos, sessão, pausa por tentativas e a área logada (Início ainda sem indicadores). Criar conta e redefinir senha chegam na fase 2.

## Requisitos

- Node 22 ou mais novo (`.nvmrc`)
- pnpm 10 (`corepack enable` já resolve)
- Docker, para Postgres, Redis e Mailpit locais

## Como rodar

> **Use pnpm, não npm.** O projeto declara `pnpm` como gerenciador e o `npm` não entende o formato dele (aparece o erro "Unable to find package manager binary"). Se o pnpm não estiver instalado, rode `npm install -g pnpm` (ou `corepack enable`, que no Windows pode pedir um PowerShell como administrador) e confira com `pnpm -v`. Se já rodou `npm install` antes, apague `node_modules` e `package-lock.json` e comece de novo com o pnpm.

```bash
pnpm install
cp .env.example .env      # em desenvolvimento pode ficar como está (SESSION_SECRET é opcional aqui)
pnpm infra:up             # Postgres, Redis e Mailpit (precisa do Docker)
pnpm db:migrate           # cria as tabelas
pnpm db:seed              # cria uma academia e duas contas de teste (recusa rodar em produção)
pnpm dev                  # front em http://localhost:5173, API em http://localhost:3001
```

Contas de desenvolvimento (criadas pelo `db:seed`), as duas com a senha `Nexus@dev2026`:

| E-mail                | Papel         | O que vê                                 |
| --------------------- | ------------- | ---------------------------------------- |
| `dono@nexus.local`    | administrador | tudo, inclusive o grupo "Administrativo" |
| `gerente@nexus.local` | gerente       | os painéis, sem gerenciar usuários       |

Abra `http://localhost:5173` (use `localhost`, não `127.0.0.1`: a API confere a origem). Em desenvolvimento o Turnstile aparece como "Verificado" e a API local não o exige.

No PowerShell do Windows, `cp` funciona; os comandos `pnpm ...` são os mesmos.

Com o front no ar, `http://localhost:5173/componentes` mostra os componentes de base e `/componentes/layout` mostra o layout das telas de login (só em desenvolvimento). A caixa de e-mail de mentira fica em `http://localhost:8025`.

## Comandos

| Comando                     | O que faz                                                                        |
| --------------------------- | -------------------------------------------------------------------------------- |
| `pnpm check`                | Lint, tipos, testes e build: o que o CI roda                                     |
| `pnpm lint` / `pnpm format` | Confere / corrige formatação e regras do Biome                                   |
| `pnpm typecheck`            | Confere os tipos de todos os pacotes                                             |
| `pnpm test`                 | Roda os testes (com `REDIS_URL` definido, inclui os testes com Redis de verdade) |
| `pnpm db:migrate`           | Aplica as migrações no banco                                                     |
| `pnpm db:seed`              | Cria a academia e as contas de desenvolvimento                                   |
| `pnpm build`                | Gera os pacotes de produção                                                      |

## Estrutura

```
apps/web         React + Vite (telas)
apps/api         Fastify (API em /api)
packages/shared  Regras que o front e a API compartilham
docs/adr         Decisões de arquitetura
docs/superpowers/plans   Planos de cada fase
```

## Decisões

- [0001 Stack](docs/adr/0001-stack.md)
- [0002 Sessões no servidor](docs/adr/0002-sessoes-no-servidor.md)
- [0003 Várias academias](docs/adr/0003-multi-academia.md)
- [0004 Entrada em dois passos e limites de tentativas](docs/adr/0004-entrada-em-dois-passos-e-limites.md)

## Fases

0. Fundações
1. Entrar: API de login, telas de e-mail, senha e erro, área logada (esta)
2. Redefinir senha e convites
3. Segurança extra: verificação em duas etapas, sessões e aparelhos
4. Acabamento
5. Publicar

Depois do login, o painel Início e os demais dashboards.

## Em produção

- Redis e Turnstile são **obrigatórios**: a API recusa subir sem `DATABASE_URL`, `SESSION_SECRET` (32 caracteres ou mais), `REDIS_URL` e `TURNSTILE_SECRET`. O front precisa de `VITE_TURNSTILE_SITE_KEY` na hora do build.
- Ajuste `TRUST_PROXY_HOPS` ao número de proxies na frente da API.
- O cookie de sessão sai como `__Host-sid` (só HTTPS).
