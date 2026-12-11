# Santa Força 2.2.2 — correções de segurança e transparência

## Alterações aplicadas
- Removido o atalho de demonstração que criava uma sessão administrativa fictícia (`demo-admin`). O acesso administrativo agora depende da autenticação real e do papel retornado por `public.profiles`.
- Removidos os manipuladores auxiliares que dependiam do botão de demonstração.
- Atualizada a identificação do aplicativo para 2.2.2 e incrementada a versão do cache do Service Worker para forçar a atualização dos arquivos.
- Atualizada a mensagem de conta para deixar explícito que a autenticação Supabase está conectada, mas os módulos esportivos ainda persistem localmente e não sincronizam os registros com o banco.
- Atualizado o texto de orientação para não sugerir a reexecução do SQL. Os scripts existentes foram preservados e nenhum foi executado ou alterado.

## Limites que permanecem
- `SF_DATA` continua sem integração efetiva com os módulos esportivos. Não se declara sincronização multiaparelho.
- Cadastro de atleta pela interface ainda não foi implementado.
- Recuperação de senha e fluxo completo de autenticação ainda precisam de teste real no navegador com contas autorizadas.
- Não foi feita alteração no Supabase, nas tabelas, políticas RLS, funções, gatilhos ou conta administrativa.
- A estrutura continua sendo PWA; não foi adicionado projeto Android/Capacitor.

## Validação
A validação estática de sintaxe JavaScript e integridade do ZIP deve ser concluída antes da distribuição. Esta correção não equivale a teste de execução no navegador nem a teste de integração com o projeto Supabase real.
