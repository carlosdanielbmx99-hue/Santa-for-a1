# Correção 2.2.4 — navegação mobile e cadastro de atletas

## O que foi corrigido
- Barra inferior mobile usa cinco espaços flexíveis iguais, sem largura fixa que desalinha os ícones quando botões ficam ocultos.
- Modalidades volta a aparecer para atletas e a página do hub de modalidades não é bloqueada pelo CSS do perfil de atleta.
- Opção **Criar conta de atleta** restaurada na tela de login.
- Formulário de cadastro coleta nome, apelido opcional, e-mail e senha; chama `SF_AUTH.signUpAthlete`, mantendo o cadastro público como papel `student` definido pelo gatilho do Supabase.
- Cache do service worker atualizado para `v304`.

## Publicação
Substitua os arquivos do projeto pelo conteúdo deste ZIP e publique o site. Não há migração SQL nova nesta correção.

A confirmação de e-mail continua dependendo da configuração de Authentication do projeto Supabase. O aplicativo não tenta contornar essa configuração.
