> Documento histórico da versão anterior. Consulte CORRECOES-2.2.0.md e TESTES-2.2.0.md para esta entrega.

# Santa Força 2.1.0 — módulos esportivos adicionais

- Preservada a interface 2.0.2, a identidade preta/dourada e a barra inferior de cinco atalhos.
- Adicionada Central esportiva com perfis individuais, estatísticas por atleta/partida, ranking estatístico e gráfico de pontos, avaliações físicas, planos, biblioteca de exercícios, escalações, quadro tático, placar local, competições, galeria, documentos, lembretes e assistente local.
- Perfil dos atletas inclui idade, posição, camisa, altura, peso, biografia e foto.
- Galeria recebe fotos comprimidas no aparelho e links HTTPS para vídeos hospedados.
- Backup JSON ampliado para os dados dos novos módulos.
- Cache PWA atualizado para `santa-forca-shell-v211`.
- Migração SQL adicionada como preparação para Supabase.
- Nenhuma área de premiações ou conquistas foi criada.

## Limitações

Os novos módulos utilizam `localStorage`. Não existe sincronização entre aparelhos ou usuários nesta versão. O placar não transmite em tempo real; chat e lembretes seguem no modo de demonstração local. O assistente faz consultas determinísticas aos dados locais e não é IA generativa. Notificações em segundo plano dependem de backend/push. O vídeo é referenciado por link e não armazenado no aparelho. O SQL Supabase é preparação, não uma integração ativa.
