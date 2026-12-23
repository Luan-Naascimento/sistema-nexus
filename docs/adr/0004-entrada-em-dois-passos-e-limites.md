# 0004. Entrada em dois passos, bilhete e limites de tentativas

Data: 23/12/2026. Situação: aceita.

## Contexto

O login é a porta de um painel com dados financeiros e pessoais de alunos. Ele precisa resistir a quem testa senhas em massa e a quem tenta descobrir quais e-mails têm conta, sem trancar o dono da academia fora do próprio sistema.

## Decisão

- **Dois passos.** O passo 1 (`POST /api/auth/identify`) recebe só o e-mail e devolve um **bilhete** assinado (HMAC) que vale 5 minutos e carrega o e-mail. O passo 2 (`POST /api/auth/login`) recebe bilhete e senha. O bilhete fica só na memória da tela: não vai para a URL nem para o armazenamento do navegador.
- **Resposta igual para quem existe e para quem não existe.** O passo 1 responde do mesmo jeito nos dois casos, e uma conta inexistente também gasta tempo de Argon2id (hash de mentira) para o tempo de resposta não denunciar nada. Toda falha de credencial devolve a mesma mensagem: "Senha incorreta. Confira e tente de novo."
- **Limites, sem trancar a conta.**
  - Por IP: 30 chamadas por minuto no passo 1 e 20 a cada 10 minutos no passo 2.
  - Por conta e IP: a 3ª falha seguida exige o Turnstile de novo; a 5ª pausa a entrada por 1 minuto, depois 5, depois 15 (resposta 429 com `Retry-After`).
  - Por conta, de qualquer IP: 10 falhas em 1 hora exigem o Turnstile para todo mundo naquele e-mail.
  - E-mails inexistentes são contados do mesmo jeito que os existentes.
  - A conta **nunca é bloqueada**: quem sabe a senha entra assim que a pausa acaba, e a redefinição de senha (fase 2) é a saída imediata.
- **Contadores no Redis**, com o e-mail guardado só como HMAC (chave derivada do `SESSION_SECRET`), então nem o Redis nem a auditoria têm e-mail em texto. Em produção o Redis é obrigatório; em desenvolvimento e nos testes há uma versão em memória com a mesma interface.
- **Turnstile fecha para falhar.** Se a Cloudflare não responder, a verificação conta como não feita (nunca como aprovada). A prova vale uma vez só.
- **Auditoria.** Cada tentativa grava um evento (`login_sucesso`, `login_falha` com o motivo, `login_bloqueado`, `captcha_falhou`, `logout`) com IP e navegador, sem senha, bilhete ou token. Uma falha ao gravar o evento não derruba o login.
- **Cookie e CSRF.** O cookie da sessão segue o [0002](0002-sessoes-no-servidor.md). Toda requisição que altera dados confere o `Origin` e exige o cabeçalho `x-nexus-csrf`.
- **Contas lembradas só com "Manter conectado".** O e-mail e o primeiro nome ficam no navegador apenas se a pessoa marcou essa opção (sinal de aparelho pessoal). Em computador compartilhado nada é guardado.

## Alternativas descartadas

- **Bloquear a conta depois de N falhas:** qualquer pessoa conseguiria tirar o dono do sistema só digitando senhas erradas.
- **Turnstile em toda tentativa:** atrito para quem acerta de primeira. Ele só aparece quando há sinal de abuso.
- **Dizer "e-mail não encontrado":** facilita montar listas de contas reais.

## Consequências

- Quem erra a senha 5 vezes espera até 15 minutos por tentativa; a tela explica e oferece redefinir a senha.
- Um atacante com muitos IPs ainda esbarra no limite de 10 falhas por hora por conta (com Turnstile).
- `TRUST_PROXY_HOPS` precisa estar certo em produção, senão o limite por IP enxerga o IP do balanceador.
