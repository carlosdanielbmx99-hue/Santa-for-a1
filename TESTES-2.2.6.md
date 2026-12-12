# Santa Força 2.2.6 — roteiro de testes

Execute estes testes depois de publicar os arquivos e aplicar a migração no Supabase, usando contas de administrador e atleta de teste.

## 1. Perfil e cadastro de atletas
- Criar atleta com nome, nascimento, categoria, modalidade, posição, altura e contato.
- Enviar foto JPG/PNG/WEBP de até 2 MB; salvar, atualizar a página e conferir se a imagem continua disponível.
- Abrir o perfil e conferir idade calculada, dados e histórico de frequência.
- Registrar presença e ausência em dois treinamentos e conferir o resumo na ficha.
- Confirmar que a lista possui um único acesso principal a Perfil/Editar, sem módulo duplicado de fichas individuais.

## 2. Frequência
- Selecionar um treinamento, registrar presença e ausência e salvar.
- Reabrir a chamada e confirmar que os registros antigos foram mantidos.
- Conferir a aparência em tela pequena e grande. A lógica de marcação deve permanecer igual à versão anterior.

## 3. Biblioteca de exercícios
- Como administrador, publicar um exercício sem vídeo e outro com vídeo MP4/WEBM/MOV.
- Testar limite superior a 50 MB e formatos não permitidos; o app deve rejeitar.
- Entrar com uma conta de atleta e conferir apenas a consulta/reprodução dos exercícios publicados.
- Confirmar que o atleta não vê os controles de publicação e exclusão.

## 4. Escalação e placar
- Criar um amistoso no calendário.
- Abrir Escalação, selecionar esse evento, escolher cinco titulares distintos e reservas sem repetição.
- Salvar e confirmar que a escalação aparece ligada ao evento.
- Iniciar o placar selecionando o mesmo jogo, alterar pontos e finalizar.
- Confirmar que o placar atualiza o jogo original no calendário e não cria uma segunda partida.

## 5. Assistente esportivo e navegação
- Como atleta, abrir os atalhos de Exercícios, Assistente e Escalações.
- Perguntar por um exercício publicado; conferir que o assistente usa a descrição cadastrada.
- Perguntar por próximos treinos/eventos; conferir datas e locais do calendário.
- Perguntar uma regra que não está publicada; o assistente deve informar que não encontrou fonte oficial, sem inventar a regra.
- Confirmar que o quadro tático não aparece na navegação principal.

## 6. Segurança e persistência
- Confirmar que um atleta não consegue publicar ou excluir exercícios.
- Confirmar que um atleta não consegue gravar escalações nem finalizar placar.
- Atualizar a página, entrar novamente e conferir se os dados remotos continuam disponíveis.
- Confirmar que os vídeos e fotos são acessíveis somente com sessão autenticada e URLs assinadas.
