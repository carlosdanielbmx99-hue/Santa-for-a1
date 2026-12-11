# Santa Força 2.2.4 — correção visual e de carregamento

## Corrigido
- O erro `permission denied for table games` não bloqueia mais o carregamento dos dados essenciais do painel. Jogos são tratados como módulo opcional: se a política RLS de `games` negar acesso, o aplicativo continua carregando atletas, treinamentos, frequência e comunicados. O erro fica registrado no console para diagnóstico.
- A navegação inferior mobile foi reconstruída com cinco áreas igualmente distribuídas, ícones SVG centralizados, rótulos alinhados e tratamento da área segura do Android.
- Removidos os efeitos conflitantes de rolagem horizontal e largura fixa dos botões que faziam os itens ficarem desalinhados.
- Cache do PWA atualizado para `santa-forca-shell-v224`.

## Observação sobre Supabase
Esta correção não altera políticas RLS nem concede acesso à tabela `games`. A área de jogos pode ficar vazia até que a política correta seja revisada no painel Supabase. Não execute SQL de setup novamente.
