# Sistema Nexus

Painel administrativo para academias (donos e gerentes): alunos, financeiro, acessos, comercial e produtos. Esta é a reconstrução do SCA, com login seguro e preparada para mais de uma academia.

> Status: **fase 0 (fundações)**. A tela de login e a API de autenticação chegam na fase 1.

## Requisitos

- Node 22 ou mais novo (`.nvmrc`)
- pnpm 10 (`corepack enable` já resolve)
- Docker, para Postgres, Redis e Mailpit locais

## Como rodar

```bash
pnpm install
cp .env.example .env      # e preencha SESSION_SECRET (veja o comentário no arquivo)
pnpm infra:up             # Postgres, Redis e Mailpit
pnpm dev                  # front em http://localhost:5173, API em http://localhost:3001
```

Com o front no ar, `http://localhost:5173/componentes` mostra os componentes de base e `/componentes/layout` mostra o layout das telas de login (só em desenvolvimento). A caixa de e-mail de mentira fica em `http://localhost:8025`.

## Comandos

| Comando                     | O que faz                                      |
| --------------------------- | ---------------------------------------------- |
| `pnpm check`                | Lint, tipos, testes e build: o que o CI roda   |
| `pnpm lint` / `pnpm format` | Confere / corrige formatação e regras do Biome |
| `pnpm typecheck`            | Confere os tipos de todos os pacotes           |
| `pnpm test`                 | Roda os testes                                 |
| `pnpm build`                | Gera os pacotes de produção                    |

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

## Fases

0. Fundações (esta)
1. Entrar: API de login, telas de e-mail, senha e erro, área logada
2. Redefinir senha e convites
3. Segurança extra: verificação em duas etapas, sessões e aparelhos
4. Acabamento
5. Publicar

Depois do login, o painel Início e os demais dashboards.
