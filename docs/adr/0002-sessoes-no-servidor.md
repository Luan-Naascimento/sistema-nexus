# 0002. Sessões guardadas no servidor, com cookie opaco

Data: 21/12/2026. Situação: aceita.

## Contexto

O painel mostra dados financeiros e pessoais de alunos. É preciso poder encerrar uma sessão na hora (troca de senha, "sair de todos os dispositivos", suspeita de invasão).

## Decisão

- Depois do login, o servidor cria uma sessão no banco e entrega um **token aleatório de 256 bits** em um cookie `__Host-` com `HttpOnly`, `Secure` e `SameSite=Lax`. No banco fica só o **hash** do token.
- A sessão expira por inatividade em 8 horas. Com "Manter conectado", dura 30 dias. O token muda a cada login.
- Front e API ficam no mesmo domínio (a API em `/api`), então não há CORS. A proteção contra CSRF combina `SameSite`, conferência do cabeçalho `Origin` e um cabeçalho próprio nas requisições que alteram dados.
- Senhas com Argon2id; redefinição por link de uso único com validade de 30 minutos.

## Alternativas descartadas

- **JWT em cookie ou no armazenamento do navegador:** não dá para revogar na hora sem criar uma lista de bloqueio, que acaba virando uma sessão no servidor de qualquer jeito.
- **Better Auth ou Supabase Auth:** resolvem o básico, mas o desenho de limites de tentativa, convites e auditoria que o projeto exige ficaria preso às escolhas da ferramenta.

## Consequências

- Cada requisição autenticada consulta o banco (barato com índice no hash do token).
- Revogar acesso é apagar linhas.
