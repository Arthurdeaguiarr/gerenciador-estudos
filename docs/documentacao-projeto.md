# Organizador de estudos com IA - Problema e requisitos

Nome do app: **Cadência**

Etapa 1 de 6 · 22/12/2026

## Problema

Quem estuda por conta própria costuma avançar no que é mais fácil de seguir, como as aulas de um curso, e deixar de lado a prática: projetos e lógica de programação. Manter a constância na rotina também é difícil, e um imprevisto desmonta o plano da semana.

**Objetivo:** ajudar o estudante a montar um plano que caiba na rotina dele, equilibre teoria e prática e se ajuste quando algo sair do previsto.

**Usuário inicial:** estudante de tecnologia que divide o tempo entre faculdade, trabalho e cursos.

## Fluxo principal

1. O usuário se cadastra.
2. Responde às perguntas iniciais.
3. O agente propõe metas e horários.
4. O usuário ajusta e confirma, e o app é liberado.
5. Durante a semana, registra o que estudou.
6. Se houver um imprevisto, avisa o agente, que propõe um novo plano.

Os diagramas dos três fluxos (primeiro acesso, semana de estudo e imprevisto) estão em `fluxos-do-app.drawio`.

## Perguntas iniciais

- O que você quer estudar e com qual objetivo?
- Em quais dias e horários você pode estudar?
- Quais matérias ou cursos já estão em andamento?
- Quanto do tempo deve ir para teoria e quanto para prática?
- Existe algum prazo, como prova, entrega ou candidatura?

## Requisitos funcionais

| Código | Módulo | O sistema deve | Prioridade |
| --- | --- | --- | --- |
| RF01 | Conta | Permitir cadastro com nome, e-mail e senha | Essencial |
| RF02 | Conta | Permitir login e logout | Essencial |
| RF03 | Conta | Permitir editar o perfil e excluir a conta com os dados | Desejável |
| RF04 | Conta | Permitir recuperar a senha por e-mail | Desejável |
| RF05 | Configuração inicial | Aplicar as perguntas iniciais antes de liberar o painel | Essencial |
| RF06 | Configuração inicial | Permitir rever e alterar as respostas depois | Essencial |
| RF07 | Matérias | Criar, listar, editar e arquivar matérias e cursos | Essencial |
| RF08 | Matérias | Classificar cada atividade como teoria ou prática | Essencial |
| RF09 | Disponibilidade | Cadastrar os dias e horários livres para estudo | Essencial |
| RF10 | Metas | Criar, editar e excluir metas semanais em horas, por matéria | Essencial |
| RF11 | Metas | Distribuir as metas nos horários disponíveis | Essencial |
| RF12 | Sessões | Registrar uma sessão com matéria, atividade, início e fim | Essencial |
| RF13 | Sessões | Editar e excluir sessões registradas | Essencial |
| RF14 | Sessões | Oferecer um cronômetro para iniciar e encerrar a sessão | Desejável |
| RF15 | Painel | Mostrar as metas e os horários da semana | Essencial |
| RF16 | Painel | Comparar horas planejadas e realizadas, por matéria e por tipo | Essencial |
| RF17 | Painel | Indicar quais metas foram alcançadas | Essencial |
| RF18 | Dashboard | Mostrar o histórico e a constância das semanas anteriores | Desejável |
| RF26 | Dashboard | Mostrar, por período, o tempo de estudo, as metas alcançadas e a divisão entre teoria e prática, por semana e por matéria | Essencial |
| RF19 | Agente | Propor metas e horários a partir das respostas iniciais | Essencial |
| RF20 | Agente | Criar e alterar metas a partir de pedidos em conversa | Essencial |
| RF21 | Agente | Mostrar a proposta para o usuário confirmar, ajustar ou recusar | Essencial |
| RF22 | Agente | Recalcular o plano quando o usuário informar um imprevisto | Essencial |
| RF23 | Agente | Pedir uma prioridade quando as horas não couberem na semana | Essencial |
| RF24 | Agente | Sugerir ajuste para a próxima semana quando uma meta não for alcançada | Desejável |
| RF25 | Agente | Avisar quando a IA estiver indisponível e direcionar à edição manual | Essencial |

## Regras de negócio

- O agente só grava ou altera metas depois da confirmação do usuário.
- Uma meta é alcançada quando as horas registradas na semana chegam às horas planejadas.
- Somas, progresso e verificação de metas são calculados pelo código, não pela IA.
- O replanejamento usa apenas os horários disponíveis. Se não couber tudo, o agente avisa e pede uma prioridade.
- Replanejar não apaga o que já foi estudado.
- Cada usuário acessa apenas os próprios dados.
- A semana vai de domingo a sábado (ABNT NBR 5892), no horário de Brasília.
- Uma sessão precisa terminar depois de começar e não pode se sobrepor a outra.
- Se o usuário recusar uma proposta, o plano atual permanece.
- Arquivar uma matéria preserva as sessões já registradas.

## Requisitos não funcionais

| Código | Categoria | Requisito | Como verificar |
| --- | --- | --- | --- |
| RNF01 | Segurança | Armazenar senhas somente com hash | Conferir o banco |
| RNF02 | Segurança | Exigir autenticação e limitar cada usuário aos próprios dados | Teste de acesso entre dois usuários |
| RNF03 | Segurança | Manter a chave da IA e os segredos somente no servidor | Revisar o repositório e o tráfego do navegador |
| RNF04 | Segurança | Limitar tentativas de login e chamadas à IA | Teste de repetição |
| RNF05 | Privacidade | Enviar à IA apenas os dados de estudo necessários | Revisar o conteúdo enviado |
| RNF06 | Confiabilidade | Validar a resposta da IA antes de usá-la | Teste com resposta inválida |
| RNF07 | Disponibilidade | Funcionar com edição manual quando a IA falhar | Teste com a IA desligada |
| RNF08 | Desempenho | Responder às operações sem IA em até 2 segundos | Medir as rotas principais |
| RNF09 | Desempenho | Indicar carregamento e desistir da IA após 30 segundos | Teste com resposta lenta |
| RNF10 | Usabilidade | Funcionar em telas de celular e de computador | Testar a partir de 360 px de largura |
| RNF11 | Acessibilidade | Permitir uso por teclado, com rótulos e bom contraste | Navegação por teclado e auditoria |
| RNF12 | Integridade | Salvar datas em UTC e exibir no horário de Brasília | Teste de sessão perto da meia-noite |
| RNF13 | Manutenção | Separar rotas, regras de negócio e acesso ao banco | Revisão do código |
| RNF14 | Qualidade | Cobrir com testes os cálculos e as rotas principais | Execução dos testes com Vitest |

## Fora da primeira versão

App nativo, notificações, importação de plano de ensino em PDF, integração com calendário e recursos em grupo.

## Tecnologias

| Parte | Escolha |
| --- | --- |
| Interface | React com Vite e o design system Astryx |
| Servidor | Node.js com Express |
| Linguagem | TypeScript, introduzido aos poucos |
| Banco de dados | MySQL com Prisma |
| Validação | Zod |
| Testes | Vitest |
| Agente | API de um modelo de IA com chamada de ferramentas (Google Gemini, `gemini-3.5-flash-lite`) |

## Próximo passo

A etapa 2 (modelagem do banco de dados) está concluída. Ver `modelagem-do-banco.md`, `schema.prisma` e `modelo-er.drawio`.

A etapa 3 (arquitetura) está concluída. Ver `arquitetura.md` e `arquitetura.drawio`.

A etapa 4 (código) está concluída, com exceção do RF04 (recuperar a senha por e-mail), que é desejável e depende de um serviço de envio de e-mail.