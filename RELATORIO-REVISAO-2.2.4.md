# Santa Força 2.2.4 — revisão técnica incremental

## Alterações incluídas nesta revisão
- Cadastro de atleta passou a solicitar data de nascimento e número de contato e enviar ambos como metadados ao Supabase Auth.
- Migração incremental adiciona os campos de perfil/ficha, vínculo `athletes.user_id`, altura e tabela de configurações do projeto sem apagar tabelas ou registros.
- Trigger de cadastro cria/vincula ficha sem duplicar pelo `profiles.athlete_id` e aplica o limite configurado no banco.
- Edição de ficha ganhou campo de altura e o salvamento remoto inclui esse campo.
- Salvamento da capacidade/nome/descrição passa a usar `sf_project_settings` e só confirma sucesso após retorno do Supabase.
- Central de Pendências do Elenco consulta fichas remotas e identifica nascimento, contato, altura, categoria e posição ausentes.
- Removida a checagem local fixa de 30 atletas no botão de novo cadastro; o limite passa a ser validado no trigger do banco.

## Limitações que impedem declarar esta entrega como completa
- O chat do pacote original ainda contém código de demonstração local em `enhancements.js`. A migração habilita publicação Realtime de `messages`, mas a interface ainda não foi substituída por uma implementação de mensagens remotas. Portanto, o chat ao vivo entre aparelhos NÃO está concluído nesta revisão.
- A migração precisa ser aplicada ao projeto Supabase antes de usar os novos campos/configurações. Não houve acesso a um projeto de teste para executar a migração ou testar RLS, trigger, cadastro e sincronização real.
- A Central de Pendências depende da existência dos campos/tabelas após a migração e foi verificada por sintaxe, não por consulta real.
- Outros módulos que ainda gravam em `localStorage` não foram convertidos integralmente para persistência remota nesta revisão.

## Testes executados localmente
- Verificação de sintaxe com `node --check` nos arquivos JavaScript externos.
- Verificação de sintaxe dos blocos JavaScript inline de `index.html`.
- Integridade do ZIP verificada após empacotamento.

## Testes não executados
- Cadastro real no Supabase, criação e vínculo da ficha, aplicação da regra de limite, leitura/escrita de configurações, políticas RLS, Realtime e sincronização entre dois aparelhos.
