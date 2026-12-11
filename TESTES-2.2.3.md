# Santa Força 2.2.3 — roteiro de validação manual

> Faça os testes com contas autorizadas e dados de teste. Não use dados pessoais reais de adolescentes até validar as permissões RLS e a proteção do ambiente.

## 1. Preparar o Auth

- No Supabase, confirme que o **Site URL** aponta para o domínio HTTPS publicado e que esse domínio está na lista **Redirect URLs**.
- Confirme que o provedor de e-mail permite enviar confirmação/recuperação. O limite padrão do SMTP embutido é baixo; para uso real, configure SMTP próprio ou Send Email Hook.
- Não rode os SQLs do ZIP. Verifique as políticas/tabelas já aplicadas pelo procedimento de auditoria do proprietário.

## 2. Administrador e atleta

1. Entre com a conta administrativa existente e confirme o banner “Dados sincronizados com o Supabase”.
2. Cadastre um atleta com nome, data de nascimento e categoria. Confirme a ficha em `public.athletes` pelo painel autorizado.
3. A criação de conta Auth de atleta ainda não tem formulário na interface. Quando a conta for criada pelo fluxo administrativo existente, confirme `role = student` e vincule o `athlete_id` à ficha correta pelo procedimento seguro do proprietário.
4. Entre com essa conta no fluxo Atleta. Confirme que não consegue abrir as páginas administrativas e que sua ficha exibida não contém contato/notas privadas de outras pessoas.

## 3. Treinamento compartilhado após limpeza local

1. No administrador, crie um treinamento com data futura, horário, local e foco.
2. Confirme que o Supabase registrou `title`, `training_date` e os demais campos.
3. Saia da conta, entre no atleta vinculado e confira a atividade na agenda/calendário.
4. Limpe os dados locais do site/aplicativo, abra novamente, faça login e confira se o treinamento continua vindo do Supabase. Limpar dados locais não deve ser usado como mecanismo de sincronização.

## 4. Chamada e relatórios

1. No administrador, abra Frequência, selecione o treinamento e marque presença/ausência para os atletas de teste.
2. Recarregue a página e confirme que as marcações continuam.
3. Abra Relatórios e confira se os totais refletem a mesma chamada, sem novo lançamento manual.
4. Entre no atleta e confirme que ele só consulta a própria frequência.

## 5. Jogos e calendário

1. Crie um jogo na área de Jogos e confirme que aparece uma vez no calendário.
2. Inicie uma partida pelo Placar ao vivo e finalize. Confirme que o registro remoto aparece em Jogos e no calendário, sem criar uma segunda cópia.
3. Entre no atleta e confirme que a partida aparece sem expor a lista de convocados.

## 6. Comunicados

1. Publique um comunicado como administrador.
2. Confirme que aparece na conta de atleta depois de sair/entrar e também no painel inicial.
3. Confirme que o atleta não vê controles de edição ou exclusão.

## O que este roteiro não consegue confirmar sem acesso ao projeto

A execução real depende do domínio publicado, do Auth, do esquema e das políticas RLS atualmente aplicadas, de uma conta de estudante vinculada e de conectividade. Os testes estáticos deste pacote não comprovam esses resultados.
