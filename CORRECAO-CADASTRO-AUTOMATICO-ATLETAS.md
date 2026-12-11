# Correção — cadastro automático de atletas

A versão mantém a estrutura anterior do Santa Força e corrige o provisionamento no banco.

## O que muda
- Quando uma nova conta de atleta é criada no Supabase Auth, o trigger cria o perfil `student`.
- Na mesma transação, cria uma ficha em `public.athletes`.
- Grava o ID da ficha em `public.profiles.athlete_id`, vinculando conta e ficha.
- A conta administrativa passa a receber a ficha na consulta da tabela `athletes`, sem cadastro manual duplicado.
- Contas administrativas não recebem ficha de atleta.

## Ativação obrigatória no Supabase
No SQL Editor, execute o arquivo `MIGRACAO-CADASTRO-AUTOMATICO-ATLETAS.sql`. É uma migração pequena e idempotente: não apaga tabelas nem registros existentes. Não execute novamente o `supabase_setup.sql` completo.

A migração vale para contas criadas depois da instalação. Contas de atleta que já existiam antes não são convertidas automaticamente, para evitar associar uma conta à ficha errada ou criar duplicatas.
