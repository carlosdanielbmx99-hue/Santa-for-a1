# Correções e identidade — Santa Força 2.2.0

- Substituído o emblema anterior pelo escudo com jogador em enterrada, mapa da Paraíba, coroa, louros, basquete e detalhes vermelhos/preto/dourado.
- Slogan aplicado exatamente como aprovado: **Nossa terra, nossa força, nosso jogo.**
- Atualizados emblema do cabeçalho, logo da tela de login, banner da página inicial, marca SVG e ícone PWA.
- Criados dois seletores de acesso: Administrador e Atleta.
- Preparado o adaptador de login para validar email/senha pelo Supabase Auth e conferir o papel em `public.profiles` assim que o projeto for configurado; seleção visual não concede privilégios.
- Preparado encerramento/restauração de sessão.
- Preparado trigger SQL: contas novas começam como `student`; somente o proprietário pode promover ADM no SQL Editor.
- Adicionadas políticas de leitura do próprio cadastro/frequência do atleta e leitura de agenda/jogos/comunicados para usuários autenticados, mantendo escrita administrativa.
- Configuração Supabase vazia por segurança; autenticação não está ativa até preencher `supabase-config.js` e executar `supabase_setup.sql`.
- Cache PWA atualizado para 2.2.0.
