import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Vazio quando não há .env: gerar o cliente não precisa de banco, só migrar precisa.
    url: process.env.DATABASE_URL ?? '',
  },
})
