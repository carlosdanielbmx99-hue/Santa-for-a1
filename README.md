# Santa Força — Gestão Esportiva 2.2.4

PWA mobile-first do projeto Santa Força. Mantém a identidade visual preta e dourada, detalhes em vermelho, escudo com referência à Paraíba e o slogan **“Nossa terra, nossa força, nosso jogo.”** Esta versão dá continuidade ao projeto existente; não é uma recriação.

## O que está conectado ao Supabase nesta versão

Depois que a autenticação e as políticas remotas permitem a consulta, a camada `sf-cloud-app.js` carrega e grava os módulos centrais em uma fonte compartilhada:

- fichas básicas de atletas;
- treinamentos publicados e arquivamento lógico de treinamentos;
- chamadas/frequência por treino e atleta;
- jogos, incluindo partidas finalizadas pelo placar ao vivo;
- comunicados.

A agenda/calendário consome os mesmos registros de treinamentos e jogos. Exibir um jogo no calendário e na área de jogos não cria dois registros. A frequência e os relatórios leem o mesmo conjunto de marcações; o administrador registra cada presença uma única vez. O atleta consulta somente a própria ficha básica e a própria frequência, além dos treinamentos, jogos (sem a lista de convocados) e comunicados liberados.

A gravação administrativa só mostra confirmação depois que o Supabase retorna sucesso. Em erro de consulta, os dados compartilhados não são substituídos por valores antigos do `localStorage` como se fossem oficiais.

## Limitações conhecidas — não apresentar como sincronizado

- O módulo de autenticação aceita contas de atleta criadas pelo fluxo habilitado no Supabase Auth. O gatilho `sf_auth_user_profile_created` atribui automaticamente `role='student'`; a confirmação de e-mail, se ativada no projeto, continua sendo exigida pelo Supabase.
- Contas `student` entram sem aprovação ou vínculo manual do administrador. Se `profiles.athlete_id` estiver preenchido, o app mostra a ficha e a frequência daquela pessoa; se estiver vazio, a conta continua ativa e acessa os conteúdos compartilhados, sem receber dados pessoais de outros atletas.
- A ficha complementar do atleta (nickname, posição, camisa, altura, peso, biografia e foto), estatísticas, avaliações físicas, planos, biblioteca, escalações, quadro tático, competições complementares, galeria, documentos e lembretes ainda têm partes locais. Os perfis individuais abrem pelo cadastro de Atletas, mas seus campos extras não sincronizam entre aparelhos.
- O plano de treino não possui vínculo de chave estrangeira com a sessão em `public.trainings` no esquema fornecido. Por isso, esta versão não inventa uma associação automática entre plano e sessão.
- O esquema SQL fornecido não contém uma tabela própria de modalidades. A navegação já usa “Modalidades”, mas a classificação real por modalidade e as experiências específicas de cada esporte exigem evolução segura do esquema e das telas.
- Escalação e quadro tático permanecem funções distintas, locais e voltadas ao basquete. Permaneceram separadas para não misturar funções diferentes nem apresentar sincronização inexistente.
- O chat continua demonstrativo/local; não é chat privado ou em tempo real.
- A exclusão de atletas está bloqueada. A tabela fornecida não tem `archived_at` e a frequência possui referências com `ON DELETE RESTRICT`; apagar fichas poderia comprometer o histórico.

## Autenticação e segurança

- O aplicativo exige Supabase Auth. A seleção “Administrador/Atleta” apenas escolhe o fluxo; o papel real vem de `public.profiles`.
- Uma conta `student` sem `athlete_id` não é bloqueada: agenda, jogos e comunicados compartilhados continuam disponíveis.
- O cliente não permite alterar `role`, `athlete_id` ou `user_id` em `profiles`.
- `supabase-config.js` foi preservado. Ele contém somente a configuração pública usada pelo aplicativo. Nunca colocar `service_role` ou segredo no frontend.
- A configuração remota de RLS, URLs de autenticação, SMTP e gatilhos não foi alterada nem validada contra o projeto remoto nesta entrega.

**Não execute novamente** `supabase_setup.sql`, `MIGRACAO-2.2.1-TABELAS-AUSENTES.sql` nem outros SQLs históricos deste pacote. Eles foram mantidos para referência. Nenhuma operação foi executada no banco remoto.

## Arquivos principais alterados

- `index.html`: dashboard, navegação Modalidades, entradas de módulos, ligação das fichas individuais ao cadastro, fluxo de jogos/calendário e textos de estado.
- `sf-cloud-app.js`: sincronização remota dos módulos centrais e proteção das gravações.
- `sf-data-supabase.js`: operações de upsert e exclusão filtrada para chamadas sem duplicação.
- `auth-supabase.js`: redirecionamento seguro de confirmação/recuperação e mensagens de limite de e-mail.
- `modules-v21.js`: leitura dos dados centrais remotos quando disponíveis; os dados complementares continuam locais.
- `sw.js` e `manifest.webmanifest`: versão/cache PWA 2.2.4 e pré-cache da nova camada de sincronização.
- `README.md`, `AUTHENTICATION_SETUP.md`, `CORRECOES-2.2.4.md`, `TESTES-2.2.4.md`: documentação do estado real e validações.

## Testes e limites desta entrega

Foram verificadas a integridade do ZIP original, a sintaxe dos arquivos JavaScript (incluindo scripts inline do HTML), IDs HTML duplicados e referências locais de arquivos. Isso é validação estática; não comprova login real, políticas RLS, envio de e-mail, Storage nem persistência no Supabase remoto. Faça o roteiro de `TESTES-2.2.4.md` com as contas reais autorizadas antes de usar dados de participantes.
