# 0003. Preparado para várias academias desde o início

Data: 21/12/2026. Situação: aceita.

## Contexto

Hoje o sistema atende uma academia, mas a ideia é poder atender outras. Separar os dados depois, com o sistema em uso, é caro e arriscado.

## Decisão

- Toda tabela de negócio tem `academia_id`, e toda consulta filtra por ele.
- O Postgres reforça isso com **Row Level Security** como segunda camada: mesmo uma consulta esquecida na API não enxerga dados de outra academia.
- Quem se cadastra em "Crie agora mesmo" cria uma academia e vira o dono dela. Gerentes entram por **convite** (link de 72 horas).
- Um usuário pode ter vínculo com mais de uma academia (tabela `vinculos`, com o papel de cada um).

## Consequências

- Todo teste de acesso a dados precisa cobrir "outra academia não vê".
- As telas de administração só aparecem para os papéis dono e gerente.
