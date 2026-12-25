# Organizador de estudos com IA - Arquitetura

Etapa 3 de 6 · 22/12/2026

Diagrama desta etapa: `arquitetura.drawio`.

## Visão geral

Um repositório com duas pastas: `web` (React com Vite) e `server` (Express). O navegador fala só com o servidor, e apenas o servidor acessa o MySQL e a API de IA.

Em desenvolvimento, o Vite encaminha `/api` para o Express. Em produção, o Express entrega o `web/dist`. Assim tudo fica na mesma origem: um deploy só, sem configurar CORS.

## Pastas

```text
organizador-estudos/
├── README.md
├── docs/                      # documentação e diagramas
├── web/
│   └── src/
│       ├── paginas/           # Login, Cadastro, Configuracao, PrimeirosPassos, Metas, Painel, Dashboard, Materias, Sessoes, Agente, Conta
│       ├── componentes/
│       ├── api/               # chamadas ao servidor
│       ├── estilos/           # CSS do menu, dos gráficos e dos destaques
│       ├── sugestao.ts        # escolhe a atividade do "Estudar agora"
│       ├── useConversas.ts    # conversas com o agente, salvas no navegador
│       ├── tema.ts            # cores do app sobre o tema do Astryx
│       └── main.tsx
└── server/
    ├── prisma/schema.prisma
    ├── prisma.config.ts
    ├── src/
    │   ├── app.ts             # monta o Express
    │   ├── server.ts          # sobe o servidor
    │   ├── fila.ts            # uma gravação de plano por vez, por usuário
    │   ├── middlewares/       # autenticação, limite de tentativas, erros
    │   ├── modulos/
    │   │   ├── auth/          # auth.rotas.ts, auth.servico.ts, auth.repositorio.ts
    │   │   ├── perfil/
    │   │   ├── materias/
    │   │   ├── agenda/        # disponibilidade e indisponibilidade
    │   │   ├── metas/         # metas, blocos e painel da semana
    │   │   ├── sessoes/
    │   │   └── agente/        # ferramentas, propostas e cliente da IA
    │   ├── dominio/           # cálculos puros: datas, progresso, horários livres, regras do plano
    │   └── generated/prisma/  # gerado, fora do Git
    └── testes/
```

## Camadas (RNF13)

| Camada | Faz | Não faz |
| --- | --- | --- |
| Rotas | Recebe o pedido, valida com Zod, responde | Regra de negócio |
| Serviço | Aplica as regras | Conhecer `req` e `res` |
| Repositório | Consultas do Prisma, sempre filtradas pelo usuário | Decidir regras |
| Domínio | Funções puras, sem banco e sem HTTP | Ler ou gravar |

O `dominio/` é o primeiro lugar a testar: não precisa de banco.

## Decisões

1. **Login com JWT em cookie `httpOnly`** (`SameSite=Lax`, `Secure` em produção) e senha com bcrypt. O JavaScript da página não lê o token. O token leva um resumo do hash da senha: trocar a senha ou excluir a conta derruba os logins abertos em outros aparelhos.
2. **Prisma 7, com a versão fixada.** No Prisma 8, o suporte a MySQL ainda é inicial. Instalar `prisma@7`, `@prisma/client@7` e `@prisma/adapter-mariadb@7` (o adaptador também serve para MySQL). O projeto do servidor usa `"type": "module"`.
3. **Virada de semana:** `POST /api/semanas/:inicio/preparar` copia o plano da última semana que tem metas, só se a semana atual estiver vazia. Matérias arquivadas ficam de fora, e blocos que caem em horário indisponível não são copiados. Repetir a chamada não duplica nada.
4. **Primeiro acesso interrompido:** o painel só é liberado com `configurado_em` preenchido. Se as respostas existem e o plano não foi confirmado, o app volta para a proposta.
5. **Imprevisto:** o usuário informa o horário perdido em um formulário, o código grava a indisponibilidade e só então o agente replaneja. Funciona também sem IA.
6. **Uma proposta pendente por usuário.** Uma nova marca a anterior como recusada. Para ajustar, o usuário responde na conversa.
7. **Conversa sem tabela nova:** o navegador envia as últimas 10 mensagens. O servidor aceita só texto de usuário e de assistente. As 10 conversas mais recentes ficam no `localStorage`, separadas por usuário, e aparecem no menu lateral. Sair ou excluir a conta apaga as conversas daquele navegador.
8. **IA: API do Google Gemini, modelo `gemini-3.5-flash-lite`.** Só `modulos/agente/ia.ts` conhece o fornecedor. O modelo pode ser trocado por `IA_MODELO` no `.env`. Sem chave, o agente responde 503 e o resto do app funciona.
9. **Horário perdido:** um bloco futuro que ficou fora dos horários livres continua no plano, marcado na tela, até o usuário ou o agente remarcar.
10. **Interface com o design system Astryx** (`@astryxdesign/core`, tema neutro, ícones `lucide-react`). As telas usam os componentes e tokens dele, com CSS próprio só na navegação, nos gráficos e nos destaques (`web/src/estilos/`). As cores são azul e branco e ficam em `web/src/tema.ts`, com valores para o modo claro e o escuro, que segue o sistema. As páginas são baixadas sob demanda.
11. **Organização das telas:** quatro destinos: Início, Agente, Plano (abas Metas e Matérias) e Progresso (abas Visão geral e Sessões). Cada aba tem o seu endereço: `/metas`, `/materias`, `/dashboard` e `/sessoes`. No celular, os destinos ficam em uma barra embaixo, e o menu lateral guarda as conversas recentes, as respostas e a conta. No computador, tudo fica em uma barra lateral fixa. As janelas abrem presas embaixo no celular e no centro no computador. Com o cronômetro rodando, a tela de sessões mostra só ele.
12. **Início:** sugere uma atividade para começar (da meta em que falta mais tempo), mostra a semana e tem o campo para escrever ao agente. O planejado e o realizado por matéria e por tipo, e a meta alcançada, ficam no cartão de cada meta, em Plano.
13. **Ditado:** o microfone usa o reconhecimento de voz do navegador, que pode enviar o áudio ao fabricante dele. O texto entra no campo para revisão, e o botão só aparece onde há suporte.
14. **Proteção em produção:** o `helmet` envia os cabeçalhos de segurança (só roda script do próprio site) e `PROXIES` diz quantos proxies há na frente, para o limite de tentativas ver o IP certo.
15. **Uma gravação de plano por vez:** confirmar uma proposta e distribuir horários passam por uma fila por usuário (`fila.ts`), para duas abas não gravarem horários sobrepostos. Ela fica na memória, então o app roda em um servidor só.
16. **Arquivar uma matéria** apaga os blocos futuros dela, e o horário fica livre. As sessões e as metas ficam.

## Rotas da API

Todas começam com `/api` e, fora cadastro e login, exigem autenticação.

| Método e rota | Faz | Requisitos |
| --- | --- | --- |
| POST /auth/cadastro, /auth/login, /auth/logout | Conta e sessão | RF01, RF02 |
| GET, PATCH, DELETE /usuario | Perfil e exclusão da conta (alterar e excluir pedem a senha atual) | RF03 |
| GET, PUT /perfil | Respostas iniciais | RF05, RF06 |
| POST /configuracao/concluir | Libera o painel no caminho manual (exige uma meta) | RF05, RF25 |
| GET, POST /materias · PATCH /materias/:id | Listar, criar, editar, arquivar | RF07 |
| POST /materias/:id/atividades · PATCH, DELETE /atividades/:id | Atividades de teoria ou prática | RF08 |
| GET, PUT /disponibilidade | Substitui a grade semanal inteira | RF09 |
| GET, POST /indisponibilidades · DELETE /indisponibilidades/:id | Horários perdidos | RF22 |
| POST /semanas/:inicio/preparar | Cria o plano da semana nova | RF15 |
| GET /semanas/:inicio | Painel: metas, blocos, realizado e alcançadas | RF15 a RF17 |
| GET /semanas | Resumo das últimas 12 semanas, usado no aviso do painel | RF24 |
| GET /dashboard (`?semanas=`) | Números, gráficos e minutos por dia do período, de 1 a 52 semanas (padrão: 12) | RF18, RF26 |
| POST /metas · PATCH, DELETE /metas/:id | Metas manuais | RF10 |
| PUT /metas/:id/blocos | Troca os blocos futuros da meta; os que já começaram ficam | RF11 |
| GET (`?semana=`), POST /sessoes · PATCH, DELETE /sessoes/:id | Registro de estudo | RF12, RF13 |
| POST /sessoes/cronometro · POST /sessoes/:id/encerrar | Cronômetro | RF14 |
| POST /agente/mensagens | Conversa com o agente | RF19, RF20, RF22 a RF25 |
| GET /propostas/pendente | Proposta aguardando resposta | RF21 |
| POST /propostas/:id/confirmar, /propostas/:id/recusar | Resposta do usuário | RF21 |

### Erros

Formato único: `{ "erro": { "codigo": "...", "mensagem": "..." } }`

| Status | Quando |
| --- | --- |
| 400, 413 | Dados inválidos ou senha atual incorreta |
| 401 | Sem login |
| 404 | Não existe ou é de outro usuário |
| 409 | E-mail já cadastrado, sessão sobreposta, atividade com sessões, matéria ou meta repetida, configuração incompleta, proposta vencida |
| 429 | Limite de tentativas ou de chamadas à IA |
| 503 | IA indisponível: a tela oferece a edição manual |

## Ferramentas do agente

O agente **não tem ferramenta que grave metas**. O máximo que ele faz é criar uma proposta; quem grava é a rota de confirmação. O `usuarioId` nunca é parâmetro: vem do login.

| Ferramenta | Entrada | Saída |
| --- | --- | --- |
| consultar_semana | `semanaInicio` | Matérias ativas, metas, minutos realizados, blocos futuros, proporção de prática, prazo |
| consultar_horarios_livres | `semanaInicio` | Intervalos livres a partir de agora, já sem as indisponibilidades |
| propor_plano | `tipo`, `semanaInicio`, `metas`, `blocos`, `resumo` | Proposta criada ou lista de erros para corrigir |
| pedir_prioridade | `minutosFaltando`, `materiaIds`, `pergunta` | Pergunta mostrada ao usuário (RF23) |

Além das ferramentas, toda mensagem leva um contexto montado pelo código: data e hora, semana atual, objetivo, proporção de prática, prazo, a grade completa de horários e a proposta pendente.

### Formato de `propor_plano`

```json
{
  "tipo": "IMPREVISTO",
  "semanaInicio": "2026-12-20",
  "metas": [{ "materiaId": 3, "minutosTeoria": 60, "minutosPratica": 120 }],
  "blocos": [{ "materiaId": 3, "data": "2026-12-24", "inicioMinuto": 1170, "fimMinuto": 1290, "tipo": "PRATICA" }],
  "resumo": "Passei a prática de terça para quinta à noite."
}
```

### O que o código confere antes de aceitar

- O formato bate com o esquema Zod e as matérias são do usuário e estão ativas.
- `semanaInicio` é um domingo e os blocos caem dentro dessa semana (até sábado).
- Os blocos ficam no futuro, cabem nos horários livres e não se sobrepõem.
- Para cada matéria e tipo, os blocos somam o que falta da meta (planejado menos realizado, nunca abaixo de zero).

Uma meta com 0 minutos de teoria e de prática tira a matéria do plano daquela semana. É assim que o agente resolve quando nem tudo cabe.

Se falhar, o erro volta para o modelo corrigir. O limite é de 5 chamadas de ferramenta e 30 segundos por mensagem (RNF09).

### Ao confirmar

Revalida a proposta e, em uma transação, grava as metas listadas, troca só os blocos futuros dessas matérias e marca a proposta como confirmada. No primeiro acesso, preenche `configurado_em`. Metas não listadas e sessões não mudam.

### Privacidade (RNF05)

A IA recebe matérias, horários, metas, o objetivo de estudo e as mensagens da conversa. O código não envia nome, e-mail nem senha. Os pedidos vão com `store: false`, para a conversa não ficar no histórico do Google. No plano gratuito do Gemini, o Google pode usar o conteúdo para melhorar os produtos; no pago, não.

## Ordem de construção (etapa 4)

1. Esqueleto: `web`, `server`, Prisma e a primeira migração.
2. Cadastro, login e autenticação.
3. Matérias, atividades e disponibilidade.
4. O app já funciona sem IA, em três partes: perguntas iniciais e metas; sessões; painel.
5. Agente, propostas e replanejamento.

## Ainda em aberto

- O fluxo 1 ainda pergunta "Respondeu as perguntas?"; pela decisão 4, falta mostrar a retomada na proposta.