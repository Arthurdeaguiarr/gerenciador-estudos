# Organizador de estudos com IA

App que ajuda a montar um plano de estudos semanal, equilibrar teoria e prática e
replanejar quando surge um imprevisto. Em desenvolvimento.

## Como rodar

Requisitos: Node.js 22.12 ou mais novo (24 ou superior também serve) e MySQL 8.

```bash
# Terminal 1: servidor
cd server
npm install
cp .env.example .env   # depois, preencha os valores
npx prisma migrate dev # cria o banco e as tabelas
npm run db:generate
npm run dev

# Terminal 2: interface
cd web
npm install
npm run dev
```

A interface abre em http://localhost:5173. Para testar o servidor: `npm test` em `server`.
Os testes criam e usam um banco separado, com o sufixo `_teste`.

## Documentação

- [Problema e requisitos](docs/documentacao-projeto.md)
- [Modelagem do banco](docs/modelagem-do-banco.md)
- [Arquitetura](docs/arquitetura.md)
