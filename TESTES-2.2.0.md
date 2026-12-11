# Testes — Santa Força 2.2.0

## Verificações executadas neste pacote

| Verificação | Resultado |
|---|---|
| Integridade do ZIP (`testzip`) | Aprovado; nenhum membro corrompido |
| Arquivos no pacote | 32 arquivos |
| JavaScript externo (`node --check`) | Aprovado em 8 arquivos, incluindo `auth-supabase.js` e `supabase-config.js` |
| Scripts inline do HTML | 7 blocos extraídos; todos aprovados no `node --check` |
| IDs no HTML estático | 168 IDs; nenhum duplicado |
| Referências locais `src`/`href` | 8 referências; nenhuma ausente |
| CSS | 9 blocos analisados; nenhum erro sintático reportado por `tinycss2` |
| Slogan antigo | 0 ocorrências no HTML principal |
| Slogan aprovado | 3 ocorrências no HTML principal |
| Marca | PNG novo com transparência, escudo Paraíba/jogador de enterrada/slogan; ícone PWA atualizado |
| Cache PWA | `santa-forca-shell-v220`; assets de marca e auth incluídos no precache |
| Chaves secretas | Nenhuma Secret key ou `service_role` incluída; arquivo de config permanece vazio |

## Teste de navegador e integração real

- A tentativa de abrir o aplicativo no Chromium automatizado foi bloqueada pelo ambiente (`ERR_BLOCKED_BY_ADMINISTRATOR`) ao navegar para `127.0.0.1`. Portanto, não foi possível executar cliques reais de tela, fluxo de demonstração ou carregamento interativo nesta sessão.
- Login real não foi testado: depende da criação do projeto Supabase, preenchimento de `supabase-config.js` e execução do SQL.
- RLS e o trigger de criação de perfil não foram executados em um projeto Supabase real.
- Teste em Android físico e PWA publicado: pendentes.
- Os módulos esportivos, chat, calendário, placar, galeria e documentos ainda usam armazenamento local; não há sincronização multiusuário nesta entrega.

## Interpretação

As verificações estáticas passaram. Isso não equivale a dizer que o login está ativo nem que o app já sincroniza dados. Siga `AUTHENTICATION_SETUP.md` depois de criar o projeto Supabase e repita os testes com contas de ADM e atleta separadas.
