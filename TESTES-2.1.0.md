> Documento histórico da versão anterior. Consulte CORRECOES-2.2.0.md e TESTES-2.2.0.md para esta entrega.

# Relatório de testes — Santa Força 2.1.0

## Verificações executadas

- `node --check modules-v21.js`: aprovado.
- Extração de todos os scripts inline do HTML e `node --check` de cada bloco: aprovado (7 blocos).
- Verificação de IDs duplicados no HTML estático: nenhum encontrado.
- Verificação das referências locais de `script`, `link` e `img`: nenhuma referência ausente.
- Análise sintática de CSS com `tinycss2`: 270 regras analisadas, zero erros.
- Confirmação de chaves de backup para todos os módulos novos: presentes em `BACKUP_KEYS`.
- Confirmação de cache PWA: `santa-forca-shell-v211`.
- Revisão estática de rotas, formulários e ações dos módulos: referências declaradas presentes.
- Revisão de conteúdo: premiações/conquistas não foram adicionadas.

## Não executados / limitações

- Teste automatizado de interação no Chromium: o ambiente bloqueou a navegação (`ERR_BLOCKED_BY_ADMINISTRATOR`), tanto em `file://` quanto em `127.0.0.1`. Portanto, nenhum fluxo interativo foi declarado aprovado em execução.
- Teste em Android físico e publicação HTTPS: pendentes.
- Integração Supabase, autenticação real, RLS em execução, sincronização multiaparelho e notificações push: não implementadas nem testadas.
- O assistente é determinístico e local, não IA generativa.
- O placar é local e não transmissão ao vivo multiusuário.
- A galeria armazena fotos no navegador; vídeos entram como links HTTPS externos.
- Uploads e persistência dependem da quota do navegador.

## Observação

O pacote é uma evolução funcional do protótipo em modo de demonstração local. Antes de usar dados reais de atletas, especialmente menores, configure autenticação, consentimento, políticas de acesso, armazenamento privado e backups no backend.
