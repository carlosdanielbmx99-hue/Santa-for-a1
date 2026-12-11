# Login e permissões — Santa Força 2.2.0

## Dois fluxos separados

A tela de entrada oferece dois seletores:
- **Administrador** (`profiles.role = 'admin'`): área de gestão.
- **Atleta** (`profiles.role = 'student'`): área pessoal do atleta.

O rótulo visível é “Atleta”, mantendo `student` como valor interno para compatibilidade com o esquema já existente. A seleção na tela não concede papel. Depois de autenticar email e senha pelo Supabase Auth, o cliente consulta `public.profiles` e confere se o papel do banco corresponde ao fluxo selecionado. Contas de atleta precisam estar vinculadas a uma ficha por `athlete_id`.

## Estado de ativação

A preparação de código está incluída em `auth-supabase.js` e `supabase-config.js`, mas a autenticação ainda NÃO está ativa até que o proprietário crie o projeto Supabase, preencha Project URL/Publishable key, execute `supabase_setup.sql` e provisiona as contas. A demonstração local não autentica pessoas e não deve receber dados reais.

## Provisionamento seguro

- Novas contas criadas no Supabase Auth recebem automaticamente `role='student'` pelo trigger SQL.
- O proprietário do projeto promove somente o usuário administrativo pelo SQL Editor (`role='admin'`).
- Cada conta de atleta deve ser associada à sua ficha via `athlete_id`.
- O cliente não pode atualizar `role`, `athlete_id` ou `user_id`.
- Não existe cadastro público irrestrito nesta preparação.

Consulte `AUTHENTICATION_SETUP.md` para o passo a passo completo.

## Limites desta versão

O login preparado identifica a pessoa e valida o papel. A maior parte dos módulos esportivos ainda usa armazenamento local; chat, calendário, placar, galeria e documentos ainda não sincronizam entre usuários. Antes de usar dados reais, termine a integração CRUD/Storage/Realtime, revise RLS, conversas, backups e consentimento/privacidade, especialmente para menores.

Nunca inclua a Supabase Secret key ou `service_role` em arquivos publicados no GitHub ou no frontend. Use apenas a Publishable key (ou a chave pública `anon` legada), com RLS habilitado.
