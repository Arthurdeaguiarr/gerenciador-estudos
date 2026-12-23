import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { env } from './env.js'
import { PrismaClient } from './generated/prisma/client.js'

// Uma única instância para o servidor inteiro, usada só pelos repositórios.
export const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(env.DATABASE_URL),
})
