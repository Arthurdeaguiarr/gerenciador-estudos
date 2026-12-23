import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { env } from './env.js'
import { Prisma, PrismaClient } from './generated/prisma/client.js'

// Uma única instância para o servidor inteiro, usada só pelos repositórios.
export const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(env.DATABASE_URL),
})

// Nomes legíveis para os códigos de erro do Prisma que as regras precisam tratar.
const CODIGOS = {
  REPETIDO: 'P2002', // já existe um registro com este valor único
  EM_USO: 'P2003', // outro registro depende deste
  NAO_ENCONTRADO: 'P2025',
}

export function ehErroPrisma(erro: unknown, tipo: keyof typeof CODIGOS) {
  return erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === CODIGOS[tipo]
} 
