# Testes — Santa Força 2.0.1

## Testes executados

| Verificação | Resultado | Evidência |
|---|---|---|
| Integridade do ZIP | Aprovado | `unzip -t` sem erros no pacote final |
| Parsing HTML | Aprovado | HTML lido por parser; destinos principais presentes |
| IDs duplicados | Nenhum | Verificação do DOM estático |
| Sintaxe dos scripts inline | Aprovado | `node --check` em todos os scripts inline |
| Sintaxe dos JavaScripts separados | Aprovado | `node --check` em `enhancements.js`, `ui-v2.js` e `sw.js` |
| Parsing CSS | Aprovado | Todos os blocos `<style>` analisados sem erro |
| CSS/JS externos necessários para a UI | Nenhum | CSS e scripts incorporados no HTML |
| Imagens relativas de marca/banner | Nenhuma | SVGs embutidos como `data:` |
| Modo demonstração | Aprovado | Abriu em Chromium automatizado |
| Banner e logotipo | Aprovado | Imagens embutidas carregaram com largura natural válida |
| Tela inicial | Aprovado | Banner, cartão de próxima atividade e três indicadores visíveis |
| Perfil | Aprovado | Página e cartão visíveis; editor abriu |
| Edição de nickname, nome, camisa e posição | Aprovado | Valores salvos e exibidos na página |
| Foto de perfil | Aprovado | Imagem de teste escolhida, prévia exibida, salva e removida |
| Descartar alterações | Aprovado | Nickname anterior restaurado após descartar |
| Chat | Aprovado | Janela abriu dentro da página; mensagem de teste enviada |
| Chat e barra inferior | Aprovado | Janela não invadiu a navegação inferior |
| Configurações | Aprovado | Página aberta; busca filtrou as seções |
| Calendário | Aprovado | Dias do mês renderizados e página aberta |
| Ícones vetoriais | Aprovado | Ícones SVG embutidos no cabeçalho e navegação |
| Responsividade | Aprovado | Sem overflow horizontal em 360×800, 393×873, 432×932 e 873×393 |
| Erros JavaScript no navegador | Nenhum | Console sem erros durante os fluxos testados |
| Armazenamento em origem bloqueada | Fallback aprovado | Falha de acesso ao `localStorage` simulada; armazenamento temporário em memória funcionou |

## Limitações não testadas

- Não foi possível abrir o ZIP dentro do aparelho Android físico nem confirmar o comportamento exato do visualizador do ZArchiver.
- O fallback em memória permite usar a demonstração quando `content://` bloqueia `localStorage`, mas os dados desse contexto não sobrevivem ao fechamento ou recarregamento da página.
- Persistência entre sessões, instalação PWA e Service Worker precisam ser validados na publicação HTTPS.
- Sincronização Supabase, autenticação real e notificações push não estão ativas nesta demonstração.

Os testes interativos foram feitos com Chromium headless usando o documento HTML completo, carregado em um contexto sem acesso ao `localStorage`, exercitando o fallback de compatibilidade. Não são apresentados como teste físico em Android.
