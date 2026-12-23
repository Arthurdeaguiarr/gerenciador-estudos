# Cadência

Organizador de estudos com IA: app que ajuda a montar um plano de estudos semanal, equilibrar teoria e prática e
replanejar quando surge um imprevisto.

- Metas semanais por matéria, distribuídas nos horários livres
- Registro de sessões, com cronômetro
- Painel com planejado, realizado e histórico das semanas
- Agente de IA que propõe planos; nada muda sem a sua confirmação

Feito com React, Astryx, Express, TypeScript, MySQL e Prisma.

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

## Agente de IA (opcional)

Crie uma chave em https://platform.claude.com e coloque em `server/.env`:

```bash
ANTHROPIC_API_KEY="sua-chave"
```

O uso da API é pago. Sem a chave, o app funciona com edição manual.

## Produção

```bash
cd web && npm ci && npm run build
cd ../server && npm ci && npm run build
npx prisma migrate deploy
NODE_ENV=production npm start
```

O Express entrega a interface e a API na mesma porta. Use HTTPS: o cookie de login exige.

## Documentação

- [Problema e requisitos](docs/documentacao-projeto.md)
- [Modelagem do banco](docs/modelagem-do-banco.md)
- [Arquitetura](docs/arquitetura.md)
