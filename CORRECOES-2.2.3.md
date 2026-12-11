# Santa Força 2.2.3 — auditoria e atualização

## Corrigido nesta entrega

- Incluída `sf-cloud-app.js` para carregar e gravar atletas, treinamentos, chamadas, jogos e comunicados pelo Supabase.
- Mapeados os campos reais do SQL histórico: `trainings.title`, `training_date`, `training_time`; `athletes.birth_date`; e status de frequência `present`/`absent`.
- A chamada usa `upsert` com conflito `training_id,athlete_id`, evitando duas linhas para o mesmo atleta no mesmo treino.
- O calendário recebe os mesmos registros remotos de treinamentos e jogos. A mesma partida não é inserida novamente só por aparecer em outra área.
- O placar ao vivo agora envia uma partida finalizada para `public.games`; o registro aparece na área de jogos e no calendário.
- Estudantes consultam apenas campos básicos de sua própria ficha e suas próprias marcações de frequência. A lista de convocados dos jogos é excluída da consulta do atleta.
- Botões de edição/remoção de jogos e comunicados não são apresentados aos atletas; ações administrativas também são verificadas no código e pela camada Supabase/RLS.
- Exclusão de atleta bloqueada porque o esquema atual não oferece arquivamento e há referências históricas com `ON DELETE RESTRICT`.
- Em falha de consulta, os módulos compartilhados exibem erro e deixam de apresentar dados locais antigos como se fossem atuais.
- Dashboard substitui os indicadores antigos por próxima atividade, frequência, comunicados e atividade recente.
- A área de atletas oferece acesso direto à ficha individual preservada; os dados complementares continuam identificados como locais.
- Navegação passa a usar “Modalidades”; a limitação de não haver tabela própria de modalidades foi documentada.
- Configuração de retorno de Auth não envia explicitamente `localhost` em produção e a mensagem de rate limit foi melhorada.
- Service Worker atualizado para v2.2.3 e inclui a camada de sincronização no pré-cache.

## Decisões conservadoras

Não foram apagadas tabelas, dados ou módulos locais. Planos de treino não foram relacionados automaticamente às sessões porque o esquema fornecido não mostra uma FK para esse vínculo. Estatísticas, avaliações, perfil complementar, exercícios, escalações, táticas, competições complementares, galeria, documentos e lembretes continuam parcialmente locais. A ficha individual preserva sua apresentação e é acessível pelo cadastro, mas os campos extras não foram migrados para uma tabela inexistente. Escalação e quadro tático foram mantidos separados porque realizam tarefas distintas e são específicos do basquete.

A tela de cadastro de conta não foi inventada: embora exista uma função `signUpAthlete`, não existe formulário integrado, e a associação segura de `profiles.athlete_id` não está disponível ao cliente. Também não foi criada uma tabela `modalities` nem uma associação plano-sessão por falta de esquema verificado.

## Banco remoto e publicação

Nenhuma consulta, migração, alteração de política, criação de conta, envio de e-mail ou publicação foi executada no Supabase/GitHub remoto. Os arquivos SQL originais foram preservados como referência e não devem ser reexecutados.
