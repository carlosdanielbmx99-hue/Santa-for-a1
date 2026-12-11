SANTA FORÇA — AVISOS COMPARTILHADOS

Arquivos alterados nesta etapa:
- sf-cloud-app.js: assina mudanças da tabela public.notices pelo Supabase Realtime; ao receber INSERT/UPDATE/DELETE, consulta novamente a tabela, atualiza o estado compartilhado e redesenha os avisos. O canal é encerrado ao sair da conta.
- sw.js: cache atualizado para v301 para evitar que celulares continuem usando a versão anterior do JavaScript.

Pré-requisito no Supabase:
- A tabela public.notices deve estar incluída na publicação supabase_realtime.
- A política RLS SELECT deve permitir que as contas de alunos leiam os comunicados publicados.
- INSERT/UPDATE/DELETE devem continuar restritos ao administrador.

Observação: Realtime atualiza aparelhos conectados e com sessão ativa. Um aparelho offline verá os avisos ao reconectar/abrir o aplicativo e carregar os dados. Notificação push do sistema (mesmo com o app fechado) é uma funcionalidade separada e não foi adicionada nesta etapa.
