import 'dotenv/config'
import { defineConfig } from 'vitest/config'

// Os testes usam um banco à parte, com o sufixo _teste, para nunca tocar nos seus dados.
const url = new URL(process.env.DATABASE_URL ?? 'mysql://root@localhost:3306/organizador_estudos')
url.pathname += '_teste'

// Vale também para o preparo do banco, que roda no processo principal do Vitest.
process.env.DATABASE_URL = url.href

export default defineConfig({
  test: {
    include: ['testes/**/*.test.ts'],
    globalSetup: 'testes/preparar-banco.ts',
    fileParallelism: false, // os arquivos dividem o mesmo banco
    env: {
      DATABASE_URL: url.href,
      GEMINI_API_KEY: 'chave-falsa', // nenhum teste chama a IA de verdade
      IA_MODELO: 'gemini-3.5-flash-lite',
      JWT_SECRET: 'segredo-usado-somente-nos-testes-automatizados',
    },
  },
})
