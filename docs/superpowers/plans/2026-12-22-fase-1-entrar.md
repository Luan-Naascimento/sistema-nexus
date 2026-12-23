# Fase 1: Entrar — Plano de Implementação

> **Execução nativa** (uma sessão só). Os passos usam `- [ ]` para acompanhar.

**Objetivo:** entrar no sistema de verdade: API de login (e-mail, depois senha), sessão no servidor, limites de tentativa, Turnstile e auditoria; telas de e-mail, senha, erro e espera; modal de sessão expirada; área logada com menu lateral e Início vazio.

**Arquitetura:** `POST /api/auth/identify` confere o Turnstile e devolve um bilhete assinado de 5 min amarrado ao e-mail, sem consultar o banco (a resposta é igual exista a conta ou não). `POST /api/auth/login` recebe bilhete + senha, confere com Argon2id e cria uma sessão no Postgres; o navegador recebe só um token aleatório num cookie `HttpOnly`. Tentativas e limites ficam num armazenamento de contadores (Redis em produção, memória em testes). Front e API no mesmo domínio.

**Spec:** `claude/plano-sistema-login.md` (Projeto crm-academia) e as telas na página Login do Figma `wyr8XDw8xqCVYyOPRxQvDB`.

## Decisões desta fase (além das já aprovadas)

| Assunto         | Decisão                                                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nomes           | Tabelas e campos do contrato em português (`academias`, `usuario`, `papel`); códigos de erro e termos técnicos em inglês                                                                                                             |
| Tabelas da fase | `academias`, `usuarios`, `credenciais`, `vinculos`, `sessoes`, `eventos_auditoria`. As de redefinição, convite e 2FA entram nas fases 2 e 3                                                                                          |
| RLS do Postgres | Entra junto com a primeira tabela de negócio (alunos). Hoje nenhuma tabela de negócio existe; `academia_id` já está em `vinculos` e `sessoes`                                                                                        |
| Bloqueio        | 3 erros seguidos (conta + IP) exigem Turnstile de novo; 5 erros pausam a entrada por 1, depois 5, depois 15 min. A conta nunca é bloqueada. Extra: 10 erros na conta em 1 h, vindos de qualquer IP, exigem Turnstile para todo mundo |
| Limite por IP   | identify: 30 por minuto. login: 20 por 10 min                                                                                                                                                                                        |
| Sessão          | 8 h sem uso; "Manter conectado" 30 dias. Cookie `__Host-sid` em produção, `sid` em desenvolvimento (HTTP)                                                                                                                            |
| CSRF            | `SameSite=Lax` + `Origin` igual a `APP_ORIGIN` + cabeçalho `x-nexus-csrf` nas requisições que alteram dados                                                                                                                          |
| Turnstile       | Sem `TURNSTILE_SECRET` a API não exige (só fora de produção); em produção a variável é obrigatória                                                                                                                                   |
| Papéis          | `dono` (tudo) e `gerente` (vê todos os painéis, não gerencia usuários); lista em `packages/shared`                                                                                                                                   |

## Foco da revisão

- Conta inexistente, senha errada, conta inativa e conta sem vínculo devolvem a mesma resposta (corpo, status e mensagem).
- Contadores de tentativa contam também e-mails que não existem (o bloqueio não revela se a conta existe).
- Bilhete adulterado, de outro e-mail ou vencido é recusado.
- Requisição que altera dados sem `Origin` correto ou sem o cabeçalho é recusada.
- Sessão vencida ou apagada vira 401; o token nunca aparece no banco nem nos logs (só o hash).
- Segredos (senha, token, bilhete) não aparecem na auditoria nem em respostas de erro.
- No front: `?next=` só aceita caminho interno; erro de senha é anunciado a leitor de tela; clique duplo em "Entrar" não envia duas vezes.

---

### Tarefa 1: Contratos compartilhados

`packages/shared`: schemas de identify/login/sessão, papéis e permissões, códigos `CAPTCHA_REQUIRED` e `retryAfterSeconds`. Testes de schema e permissões.

### Tarefa 2: Banco de dados

Schema Drizzle das seis tabelas, migração SQL gerada, migrador, `createTestDb` com migrações aplicadas, seed de desenvolvimento (recusa rodar em produção). Testes: e-mail único, vínculo único por usuário e academia, apagar usuário apaga credencial e sessões.

### Tarefa 3: Primitivas de segurança

Hash de senha Argon2id (com verificação falsa), bilhete HMAC, token de sessão com hash SHA-256, armazenamento de contadores (memória e Redis), política de tentativas, verificador Turnstile. Teste de cada uma, incluindo o Redis real quando `REDIS_URL` existir.

### Tarefa 4: API de autenticação

Rotas identify, login, logout e sessão; plugins de CSRF e de sessão; auditoria; permissões por rota. Testes de integração com PGlite cobrindo o foco da revisão.

### Tarefa 5: Front, infraestrutura

Cliente da API, consulta de sessão, guardas de rota com `?next=`, contas lembradas no navegador, caixa do Turnstile.

### Tarefa 6: Front, telas

E-mail, senha, senha incorreta, espera após tentativas, modal de sessão expirada. Foco automático, Enter envia, olho da senha, aviso de Caps Lock, autocomplete correto.

### Tarefa 7: Área logada

Menu lateral e topo como no Início do Figma, Início vazio, menu do usuário com "Sair".

### Tarefa 8: Verificação e entrega

API de verdade contra Postgres, front no navegador, `pnpm check`, CI com Postgres e Redis, README, ADR, status no doc do projeto, zip.
