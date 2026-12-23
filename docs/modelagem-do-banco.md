# Organizador de estudos com IA - Modelagem do banco de dados

Etapa 2 de 6 · 22/12/2026

Arquivos desta etapa: `schema.prisma` e `modelo-er.drawio`.

## Diagrama

```mermaid
erDiagram
    usuario ||--o| perfil_estudo : "responde"
    usuario ||--o{ materia : "cria"
    usuario ||--o{ disponibilidade : "cadastra"
    usuario ||--o{ indisponibilidade : "informa"
    usuario ||--o{ proposta : "recebe"
    materia ||--o{ atividade : "tem"
    materia ||--o{ meta_semanal : "tem"
    atividade ||--o{ sessao_estudo : "registra"
    meta_semanal ||--o{ bloco_planejado : "distribui em"
```

## Tabelas

| Tabela | O que guarda | Requisitos |
| --- | --- | --- |
| usuario | Conta, com a senha somente em hash | RF01 a RF03, RNF01 |
| perfil_estudo | Respostas iniciais: objetivo, proporção de prática e prazo | RF05, RF06 |
| materia | Matérias e cursos; arquivar preenche `arquivada_em` | RF07 |
| atividade | Itens de uma matéria, cada um de teoria ou prática | RF08 |
| disponibilidade | Horários livres que se repetem toda semana | RF09 |
| indisponibilidade | Horário perdido em um imprevisto, em uma data específica | RF22 |
| meta_semanal | Minutos de teoria e de prática por matéria em uma semana | RF10, RF16 |
| bloco_planejado | Em que dia e horário cada meta será cumprida | RF11, RF15 |
| sessao_estudo | O que foi de fato estudado | RF12 a RF14 |
| proposta | Plano sugerido pelo agente, aguardando resposta | RF19 a RF22 |

## Decisões

1. **Quatro tabelas além das seis previstas.** `perfil_estudo` separa as respostas iniciais dos dados de login. `bloco_planejado` é necessária porque a meta diz quanto estudar, e não quando. `proposta` guarda a sugestão sem tocar nas metas antes da confirmação. `indisponibilidade` registra o horário perdido em um imprevisto, para que um novo replanejamento na mesma semana não volte a usá-lo.
2. **Meta com teoria e prática separadas.** Sem isso, não dá para comparar o planejado com o realizado por tipo (RF16). O total da meta é a soma das duas colunas.
3. **Nada de total ou "meta alcançada" no banco.** Os valores são calculados a partir das sessões, então continuam certos quando uma sessão é editada ou excluída.
4. **Sessão ligada à atividade.** A matéria e o tipo vêm da atividade, sem repetir dados.
5. **Horário recorrente em minutos.** "Segunda às 19h30" é `dia_semana = 2` e `inicio_minuto = 1170`, no horário de Brasília (1 = domingo, 7 = sábado). Só os instantes (sessões e registros) são salvos em UTC.
6. **Duração em minutos inteiros.** Evita erro de arredondamento com horas decimais.
7. **Nome de matéria único, mesmo arquivada.** Ao tentar criar uma matéria com o nome de uma arquivada, o app oferece desarquivar a existente.
8. **Sessão que passa da meia-noite de sábado** conta inteira na semana em que começou.

## Regras que ficam no código

| Regra | Onde validar |
| --- | --- |
| A sessão termina depois de começar e não se sobrepõe a outra do mesmo usuário | Ao salvar a sessão, inclusive com o cronômetro aberto |
| `semana_inicio` é sempre um domingo | Ao criar meta ou proposta |
| `percentual_pratica` vai de 0 a 100; `dia_semana`, de 1 a 7; o fim é maior que o início | Validação com Zod |
| Os blocos cabem na disponibilidade, descontadas as indisponibilidades, e não se sobrepõem | Ao salvar o plano |
| A meta é alcançada quando o total realizado (teoria e prática) chega ao total planejado | No cálculo do painel |
| Cada usuário só acessa os próprios dados | Toda consulta filtra pelo usuário autenticado |
| Metas só mudam por confirmação | A confirmação grava as metas e muda o status da proposta na mesma transação |
| Replanejar não apaga o estudado | Altera só blocos futuros; `sessao_estudo` não é tocada |

## Exclusões

- Uma atividade com sessões não pode ser excluída (`Restrict`) nem mudar de tipo (regra no código). Isso preserva o histórico.
- Para excluir a conta, o código apaga primeiro as sessões do usuário e depois o usuário, na mesma transação. O restante é apagado em cascata.

## Fica para depois

A recuperação de senha (RF04, desejável) vai precisar de uma tabela de tokens, adicionada em uma migração própria.

## Pontos em aberto para a arquitetura

- **Virada de semana:** as metas são salvas por semana. Falta definir como a semana nova recebe o plano. Sugestão: copiar as metas e os blocos da semana anterior na primeira abertura do painel.
- **Primeiro acesso interrompido:** pela documentação, o painel é liberado após a confirmação do plano (`configurado_em` preenchido). O diagrama do fluxo 1 verifica apenas se as perguntas foram respondidas. Sugestão: seguir a documentação e retomar na proposta.

## Próximo passo

Etapa 3: arquitetura (pastas do projeto, rotas da API e contrato das ferramentas do agente).