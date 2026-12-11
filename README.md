# Santa Força — Gestão Esportiva 2.2.2

PWA mobile-first do projeto Santa Força Basquete Social. Identidade visual preto/dourado com detalhes em vermelho, escudo paraibano e o slogan **“Nossa terra, nossa força, nosso jogo.”** Esta entrega dá continuidade ao aplicativo existente; não é uma recriação.

## Estado real desta versão

- O acesso à aplicação exige autenticação pelo Supabase. O atalho de demonstração que criava uma sessão administrativa fictícia foi removido.
- O papel (`admin` ou `student`) é consultado em `public.profiles`; o cliente não concede privilégios administrativos.
- O arquivo `supabase-config.js` contém a Project URL e a Publishable key pública do projeto já utilizado. Nenhuma Secret/service_role deve ser colocada no frontend.
- O administrador existente deve ser preservado. Não recrie a conta nem altere seu papel durante esta atualização.
- Os módulos esportivos continuam salvando os dados em `localStorage` neste aparelho. A camada `SF_DATA` existe, mas ainda não foi conectada aos módulos; portanto, não há sincronização multiaparelho nem chat em tempo real.
- O cadastro de atleta ainda não possui formulário integrado à interface. A função de cadastro existente no módulo de autenticação não significa que o fluxo esteja disponível ao usuário.
- Recuperação e atualização de senha estão implementadas parcialmente e ainda precisam de teste real no navegador com uma conta autorizada.
- O projeto continua sendo uma PWA. Esta entrega não inclui projeto Android nativo, Capacitor ou APK.

## Funcionalidades presentes no aplicativo

O projeto preserva as áreas já existentes de atletas, treinamentos, frequência/chamadas, relatórios, calendário, jogos, comunicados, notificações, chat demonstrativo, perfil, configurações e módulos esportivos complementares: estatísticas, avaliações esportivas, planos de treino, biblioteca de exercícios, escalações, quadro tático, placar, competições, galeria, documentos, lembretes e assistente esportivo local.

A presença de uma tela ou módulo não significa que seus dados estejam sincronizados com o Supabase. Os registros esportivos permanecem locais até que cada módulo seja integrado e testado individualmente.

## Supabase: preservação do ambiente existente

O projeto Supabase já foi configurado em etapas anteriores. **Não execute novamente `supabase_setup.sql`, não execute a migração 2.2.1 e não recrie tabelas, políticas RLS, funções, gatilhos ou a conta administrativa.** Os arquivos SQL foram mantidos no ZIP apenas como histórico/referência; não fazem parte de uma etapa a executar nesta atualização.

Nenhuma alteração foi feita no banco de dados nesta correção. A autorização efetiva continua dependendo das políticas RLS existentes no Supabase, que precisam ser verificadas em uma auditoria própria antes de usar dados reais.

## Arquivos principais

- `index.html`: interface e lógica principal do aplicativo.
- `modules-v21.js` e `enhancements.js`: módulos e funcionalidades complementares, ainda com persistência local.
- `supabase-config.js`: Project URL e Publishable key pública.
- `auth-supabase.js`: autenticação, consulta do perfil e validação do papel.
- `sf-data-supabase.js`: camada de dados Supabase ainda não conectada aos módulos esportivos.
- `sw.js` e `manifest.webmanifest`: instalação PWA e cache.
- `supabase_setup.sql` e `MIGRACAO-2.2.1-TABELAS-AUSENTES.sql`: arquivos históricos; **não executar novamente**.
- `AUTHENTICATION_SETUP.md`: estado e cuidados do login no ambiente existente.

## Testes e limitações

A integridade do ZIP e a sintaxe JavaScript podem ser verificadas estaticamente. Isso não substitui teste de navegador, autenticação real, validação das políticas RLS, Storage ou teste em dispositivos. Consulte `CORRECOES-2.2.2.md` e `TESTES-2.2.0.md` para os registros desta entrega.

Antes de inserir dados reais — especialmente dados de adolescentes — é necessário validar permissões, privacidade, consentimento aplicável, moderação e backups seguros.
