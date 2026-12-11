# Santa Força 2.2.2 — estado da autenticação Supabase

## Ambiente existente

O projeto já utiliza um projeto Supabase configurado. `supabase-config.js` contém a Project URL e a Publishable key pública correspondentes. O cliente usa Supabase JS v2 e consulta `public.profiles` após autenticar para confirmar o papel da conta.

**Esta documentação não solicita a criação de outro projeto nem a repetição da configuração inicial.** A conta administrativa existente, as tabelas, políticas RLS, funções e gatilhos devem ser preservados.

## Regras importantes

- `admin`: acesso administrativo.
- `student`: acesso de atleta.
- O papel é lido de `public.profiles`; não é escolhido nem enviado pelo formulário de login.
- Uma conta `student` precisa ter `athlete_id` vinculado à ficha correspondente para entrar.
- Não recrie a conta administrativa, não altere seu papel e não rode novamente `supabase_setup.sql`.
- Não execute `MIGRACAO-2.2.1-TABELAS-AUSENTES.sql` como parte desta correção. Qualquer alteração de banco exige primeiro uma auditoria do estado atual e autorização explícita.
- Nunca coloque Secret key ou `service_role` no frontend ou no GitHub. A Publishable key é pública e depende das políticas RLS para proteção dos dados.

## O que o aplicativo faz hoje

1. O usuário escolhe Administrador ou Atleta na tela inicial.
2. O formulário autentica por e-mail e senha no Supabase Auth.
3. O aplicativo consulta o perfil em `public.profiles` e compara o papel retornado com o tipo de acesso escolhido.
4. Para atleta, o acesso é bloqueado se não houver `athlete_id` associado.
5. A sessão autenticada pode ser restaurada pelo cliente Supabase.

O antigo atalho que criava uma sessão administrativa fictícia foi removido. Não existe acesso administrativo de demonstração por esse botão.

## Limitações conhecidas

- Ainda não há formulário de cadastro de atleta integrado à interface. A função `signUpAthlete` no módulo não constitui, por si só, um fluxo acessível no aplicativo.
- A recuperação de senha está ligada ao Supabase Auth, mas o fluxo de retorno e atualização da senha precisa de teste real em navegador.
- Os módulos esportivos, chat, placar, documentos e galeria continuam usando armazenamento local. `sf-data-supabase.js` ainda não está integrado aos módulos; não afirmar sincronização multiaparelho ou tempo real.
- O projeto continua PWA e não contém configuração Android/Capacitor nesta versão.

## Verificações permitidas sem alterar o banco

Para uma auditoria posterior, consultar somente:

- se o projeto Supabase correspondente continua acessível;
- se a conta administrativa existente autentica normalmente;
- se o perfil dessa conta mantém `role = admin`;
- se os perfis de atletas existentes têm `role = student` e vínculo correto em `athlete_id`;
- se as políticas RLS atuais permitem somente as operações previstas.

Essas verificações devem ser somente leitura. Não executar SQL de criação, migração, promoção de usuário ou alteração de políticas sem autorização explícita.
