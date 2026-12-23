# Organizador de estudos com IA
 
Projeto de portfólio de Arthur: um organizador de estudos com agente de IA.
 
## Contexto do projeto
 
Leia antes de qualquer tarefa:
 
- Problema, requisitos e regras de negócio: @docs/documentacao-projeto.md
- Modelagem do banco: @docs/modelagem-do-banco.md
- Arquitetura, rotas e ferramentas do agente: @docs/arquitetura.md
 
O schema do banco está em `server/prisma/schema.prisma`. Os diagramas estão em `docs/*.drawio`.
 
## Como trabalhar
 
- Siga a "Ordem de construção" da arquitetura, um passo por vez. Ao fim de cada passo, pare para revisão.
- Arthur está aprendendo TypeScript: escreva código simples e explique as decisões.
- Não use Next.js.
- Use Prisma 7 (`prisma@7`), nunca a 8.
- A semana vai de domingo a sábado, no horário de Brasília.
- Não rode a primeira migração antes de Arthur confirmar que revisou o banco.
- Se o código precisar divergir da documentação, pergunte antes e atualize o documento em `docs/`.
- Nunca coloque chaves ou senhas no repositório. Use `.env` e mantenha um `.env.example`.
 