# Santa Força 2.2.3 — autenticação Supabase

## O que o aplicativo valida

1. O usuário escolhe Administrador ou Atleta apenas para selecionar o fluxo de entrada.
2. O app autentica e-mail e senha pelo Supabase Auth.
3. O papel é consultado em `public.profiles`; a escolha na interface não concede privilégios.
4. Uma conta `student` precisa ter `athlete_id` vinculado à sua ficha. Sem o vínculo, o acesso é bloqueado.
5. O gatilho descrito nos SQLs históricos cria perfil com papel inicial `student`. A existência desse gatilho no arquivo não prova que ele está ativo no projeto remoto.

O atalho `demo-admin` não existe e não deve ser reintroduzido. Preserve a conta administrativa atual.

## Confirmação de e-mail e retorno para o domínio publicado

O módulo `auth-supabase.js` usa a URL HTTPS da publicação quando a aplicação está hospedada em HTTPS. Quando executado em `localhost`, ele não envia `localhost` como destino explícito e deixa o Supabase usar o `Site URL` configurado no painel.

No painel do projeto Supabase, confira **Authentication → URL Configuration**:

1. Em **Site URL**, coloque a URL HTTPS real em que o Santa Força está publicado, por exemplo `https://SEU-DOMINIO/`. Substitua pelo domínio verdadeiro; não mantenha `http://localhost:3000` como endereço principal de produção.
2. Em **Redirect URLs**, adicione o domínio publicado e os caminhos necessários. Para um site estático na raiz, pode ser `https://SEU-DOMINIO/**`. Adicione localhost apenas como URL adicional se ainda for usado em desenvolvimento.
3. Se o template de confirmação tiver sido personalizado para usar `{{ .SiteURL }}`, revise-o. Quando a chamada fornece `redirectTo`, o template customizado pode precisar usar `{{ .RedirectTo }}`. Não remova o link de confirmação nem desative confirmação de e-mail apenas para contornar erro de redirecionamento.
4. Faça o teste a partir do domínio publicado e confirme que o link retorna ao domínio HTTPS correto.

A documentação oficial explica que o `Site URL` é o destino de fallback e que um `redirectTo` precisa estar na lista permitida. Consulte as referências oficiais na documentação Supabase antes de mudar templates: Redirect URLs e Email templates.

## `email rate limit exceeded`

A camada do aplicativo agora apresenta uma mensagem compreensível quando o provedor limita e-mails. Ela não contorna nem tenta aumentar o limite pelo frontend.

O provedor de e-mail padrão do Supabase está atualmente limitado a 2 mensagens por hora por projeto e também restringe o envio a endereços autorizados da equipe. Para uso real, configure SMTP próprio ou o Send Email Hook; depois, configure o limite em **Authentication → Rate Limits** conforme a capacidade do serviço escolhido. Apenas aumentar o plano não altera esse limite padrão. Configure SPF/DKIM/DMARC com o provedor de e-mail.

## Cadastro de atleta e vínculo à ficha

- O método `signUpAthlete` cria uma conta Auth com metadados de nome e não aceita papel administrativo fornecido pelo cliente.
- Ainda não há tela de cadastro no app, portanto o usuário final não consegue iniciar esse fluxo pela interface desta versão.
- O gatilho histórico cria `public.profiles` com `role = 'student'`, mas a associação `profiles.athlete_id` exige uma ação administrativa protegida. O aplicativo não atualiza esse campo e não deve receber permissão para fazê-lo.
- Antes de liberar um atleta, confirme no painel administrativo que a conta é `student` e vincule-a à ficha correta usando o processo administrativo seguro mantido pelo proprietário do banco. Não execute SQL de criação nem reaplique os arquivos de setup para isso.

## O que não fazer

- Não alterar `role`, `athlete_id` ou `user_id` pelo navegador.
- Não incluir Secret/service_role no código, no GitHub ou em arquivos distribuídos.
- Não desativar RLS nem tornar tabelas privadas publicamente legíveis para “fazer funcionar”.
- Não executar novamente `supabase_setup.sql` ou as migrações históricas do ZIP.
- Não recriar ou promover a conta administrativa existente sem auditoria e autorização.

As políticas e gatilhos remotos não foram inspecionados nesta entrega. As operações reais só podem ser confirmadas com o projeto e contas autorizadas.
