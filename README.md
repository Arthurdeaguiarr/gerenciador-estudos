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

Crie uma chave em https://aistudio.google.com/apikey e coloque em `server/.env`:

```bash
GEMINI_API_KEY="sua-chave"
```

Reinicie o servidor depois de salvar. Sem a chave, o app funciona com edição manual.

O modelo padrão (`gemini-3.5-flash-lite`) tem um plano gratuito, com limite de uso. Nele, o Google pode usar o
conteúdo enviado para melhorar os produtos; no plano pago, não.

## Produção

Variáveis de ambiente, além das que estão em `server/.env.example`:

- `PROXIES=1`: quase toda hospedagem põe um proxy na frente do app. Sem isso, o limite de tentativas de
  login trata todos os visitantes como um só.
- `JWT_SECRET`: gere um novo com `openssl rand -hex 32`. Não use o do seu computador.
- `DATABASE_URL`: em um MySQL de fora do servidor, acrescente `?ssl=true` ao fim. Use um usuário só deste
  banco, e não o `root`.

```bash
cd web && npm ci --include=dev && npm run build
cd ../server && npm ci --include=dev && npm run build
npx prisma migrate deploy # cria ou atualiza as tabelas
npm start
```

O Express entrega a interface e a API na mesma porta. Use HTTPS: o cookie de login exige. Rode um servidor só:
os limites de tentativas e a fila de gravações ficam na memória dele.

## Documentação

- [Problema e requisitos](docs/documentacao-projeto.md)
- [Modelagem do banco](docs/modelagem-do-banco.md)
- [Arquitetura](docs/arquitetura.md)
