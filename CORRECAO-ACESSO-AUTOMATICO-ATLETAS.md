# Correção — acesso automático de atletas

- O cadastro público recebe automaticamente o papel `student` pelo gatilho de perfil já existente.
- O login não exige `athlete_id` nem aprovação/vínculo do administrador.
- Sem `athlete_id`, o atleta acessa os conteúdos compartilhados (agenda, jogos e comunicados), mas o app não consulta fichas ou frequências de outras pessoas.
- Quando uma conta já possuir `athlete_id`, ela continua vendo somente a própria ficha e frequência.

## Aplicação
Substitua os arquivos do projeto no GitHub pela versão deste pacote e publique o site. Não é necessária nova migração SQL para liberar o login.

No Supabase, mantenha habilitado o cadastro público (Authentication → Sign In / Providers → Email) e a confirmação de e-mail conforme a configuração desejada.
