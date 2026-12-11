# Santa Força 2.2.5 — Pacote Atualizado para GitHub e Supabase

## Arquivos incluídos neste pacote
- `MIGRACAO-2.2.5-COMPLETA.sql` — Migração SQL incremental e idempotente (preserva dados existentes).
- `index.html` — Formulário completo de cadastro de atleta, modal de ficha com cálculo de idade e altura/estatísticas, configurações de limite de atletas e botão de Chat reativado.
- `auth-supabase.js` — Validação de capacidade (`sf_check_athlete_capacity`) e envio de `birth_date` e `contact` nos metadados da conta.
- `sf-data-supabase.js` — Suporte a `project_settings` e inserção autenticada de mensagens/conversas.
- `sf-cloud-app.js` — Persistência real de `project_settings`, Central de Pendências do Elenco e Chat ao Vivo via Supabase Realtime.
- `styles.css` — Estilos temáticos do Santa Força (preto, dourado `#e5b84b` e vermelho `#d94b4b`).

## Passo a passo de aplicação
1. Abra o **SQL Editor** no painel do seu projeto Supabase, cole o conteúdo de `MIGRACAO-2.2.5-COMPLETA.sql` e execute.
2. Em **Database → Replication**, confirme que `messages`, `athletes` e `project_settings` estão ativados no Realtime.
3. Envie os arquivos modificados para o seu repositório no **GitHub** e publique (GitHub Pages / hospedagem estática).
