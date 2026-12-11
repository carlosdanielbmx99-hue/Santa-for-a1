# Santa Força 2.2.5 — correção da inicialização Supabase

## Configuração
- `supabase-config.js` centraliza a Project URL e a publishable key pública do projeto.
- O SDK oficial `@supabase/supabase-js` v2 é carregado pelo CDN antes dos scripts de autenticação e dados.
- Os scripts usam `defer` e são declarados na ordem de dependência.
- A chave incluída é pública (publishable). Nunca coloque `service_role` ou `secret key` no frontend.

## Publicação pelo GitHub
1. Extraia o ZIP.
2. No repositório do Santa Força, substitua os arquivos pelos arquivos desta pasta, mantendo todos na mesma raiz em que está o `index.html`.
3. Confirme que `supabase-config.js` foi enviado junto com `index.html` e os demais arquivos.
4. Faça commit e aguarde a publicação do GitHub Pages/hospedagem.
5. Abra o site e faça uma recarga forçada ou limpe os dados/cache do site se a hospedagem/CDN ainda servir a versão anterior.

## Banco de dados
Esta correção de configuração não exige SQL adicional. O arquivo `MIGRACAO-2.2.5-COMPLETA.sql` foi mantido no pacote, mas **não execute novamente sem verificar o estado do banco**. O cadastro automático de ficha depende de o trigger `sf_auth_user_profile_created`, a função `sf_create_profile_for_auth_user` e as colunas/tabelas esperadas já existirem. Se ainda não foram aplicados, revisar a migração com o schema real antes de executá-la.

## Auditoria e limites dos testes
- Verificados os arquivos presentes no ZIP, a ordem de scripts, a existência de chamadas `createClient`, login, cadastro, sessão, logout, leitura/gravação e trigger SQL descrito na migração.
- A sintaxe JavaScript foi validada localmente com `node --check`.
- Não foi possível autenticar contra o projeto real, criar usuário de teste, confirmar políticas RLS, confirmar os dados das tabelas ou testar Realtime sem acesso de execução ao projeto Supabase.
- Login de administrador depende de `profiles.role = 'admin'` e das políticas RLS existentes permitirem que o usuário leia seu próprio perfil.
- O fluxo de cadastro cria `profiles` e `athletes` pelo trigger SQL após criação da conta. Se a confirmação de e-mail estiver habilitada, a sessão pode não ser criada até a confirmação.
- Não há Service Worker no pacote fornecido; os parâmetros de versão nos scripts ajudam a evitar reaproveitamento de arquivos JS antigos pelo cache HTTP, mas a política de cache da hospedagem também deve ser considerada.
