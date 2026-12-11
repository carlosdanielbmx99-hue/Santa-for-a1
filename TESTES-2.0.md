# Santa Força 2.0 — relatório de testes

Data da revisão: 10/12/2026.

## Executados

| Verificação | Resultado | Observação |
|---|---|---|
| Integridade do ZIP de origem | Aprovada | Arquivo original pôde ser lido e extraído sem erro. |
| `node --check app.js` | Aprovado | Sem erro de sintaxe. |
| `node --check enhancements.js` | Aprovado | Sem erro de sintaxe. |
| `node --check ui-v2.js` | Aprovado | Sem erro de sintaxe. |
| Scripts inline do HTML | Aprovados | Os dois blocos inline foram extraídos e validados com Node. |
| IDs duplicados no HTML | Aprovado | Nenhum duplicado; 160 IDs estáticos. |
| Referências literais a IDs | Aprovado | 147 referências comparadas; nenhuma referência sem ID correspondente nos arquivos/templating. |
| Páginas principais no HTML | Aprovado | Dashboard, Perfil, Calendário, Chat e Configurações existem como destinos HTML. |
| Manifesto PWA | Aprovado | JSON válido. |
| Caminhos locais `src`/`href` | Aprovado | Nenhum arquivo local referenciado em falta. |
| Presença dos assets principais | Aprovado | `brand.svg` e `hero-banner.svg` existem no pacote. |
| Sintaxe XML dos SVG | Aprovada | Os dois SVGs podem ser analisados como XML. |
| ZIP final | Aprovada | CRC conferido após empacotamento; todos os arquivos são legíveis. |

## Não executados / não aprovados

- Não foi possível concluir uma sessão interativa de Chromium: o navegador fornecido pelo ambiente interceptou endereços `localhost`, `127.0.0.1` e `file://` com a página de bloqueio da organização antes de carregar o HTML do aplicativo. Portanto, cliques, renderização efetiva, upload de imagem, salvamento e navegação não são declarados aprovados em navegador.
- Não foi realizado teste em aparelho Android físico.
- Não foi testada instalação PWA por HTTPS/Render nesta sessão.
- Não há Supabase conectado; sincronização remota, login real, permissões de servidor, reset de senha e push não estão ativos.

## Observação importante para o teste no Android

A URL `content://ru.zdevs.zarc` é o visualizador de arquivos do ZArchiver, não a URL de um site. Para testar o pacote como PWA, extraia/publicar a pasta completa em HTTPS e abra o endereço servido no Chrome. O Service Worker só funciona em contexto seguro (HTTPS ou localhost); a pré-visualização de um arquivo isolado não reproduz esse ambiente.
