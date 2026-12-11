# Santa Força 2.0.1 — correção de carregamento e apresentação

## Causa identificada nas capturas

As capturas foram abertas em `content://ru.zdevs.zarc`. A versão 2.0 ainda dependia de arquivos CSS, JavaScript e SVG externos por caminhos relativos (`./ui-v2.css`, `./enhancements.js`, `./ui-v2.js`, `./brand.svg` e `./hero-banner.svg`). Nesse contexto, o visualizador do ZArchiver não estava carregando esses recursos. Isso explica os sintomas: cartões e grids sem estilo, banner e marca quebrados, perfil como texto corrido e página de chat vazia.

## Correções aplicadas

- CSS da interface 2.0 incorporado ao próprio `index.html`.
- JavaScript de perfil, calendário, jogos, comunicados e notificações incorporado ao `index.html`.
- JavaScript da navegação e dashboard incorporado ao `index.html`.
- Marca e banner SVG incorporados como imagens `data:`; não dependem mais de arquivos relativos na renderização.
- Registro do Service Worker limitado a HTTP/HTTPS; `content://` não tenta registrar um Service Worker.
- Cache PWA alterado de `santa-forca-shell-v20` para `santa-forca-shell-v201`.
- Os arquivos separados originais continuam no ZIP para compatibilidade e manutenção do projeto.

## O que deve mudar na tela

- Início: saudação em linha, banner em cartão, bloco do próximo treino, três cartões de indicadores, atividades recentes em cartões e atalhos organizados em grade.
- Perfil: avatar circular, nome e nickname centralizados, informações de camisa e posição em cartões, estatísticas em três colunas e editor com campos organizados.
- Chat: janela de conversa passa para a página Chat e fica visível ao selecionar o atalho inferior.

## Limitações

- Esta versão continua sendo uma demonstração local; Supabase, autenticação real, sincronização e notificações push ainda não estão ativos.
- `content://` pode não oferecer armazenamento persistente. Para salvar dados entre sessões e instalar o PWA, publicar em HTTPS continua recomendado.
- Não foi possível executar o pacote no aparelho Android físico do usuário.
