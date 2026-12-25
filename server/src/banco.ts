import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { env } from './env.js'
import { Prisma, PrismaClient } from './generated/prisma/client.js'

// O MySQL 8 guarda em memória quem já entrou, e esse registro some quando ele reinicia.
// No primeiro login depois disso, o driver precisa da chave pública do MySQL para enviar
// a senha cifrada. Sem esta opção ele se recusa a pedir a chave, e toda consulta falha.
// Só vale para o banco local: em uma rede, alguém no caminho poderia trocar a chave.
function montarUrl() {
  const url = new URL(env.DATABASE_URL)
  if (['localhost', '127.0.0.1'].includes(url.hostname)) {
    url.searchParams.set('allowPublicKeyRetrieval', 'true')
  }
  return url.href
}

// Uma única instância para o servidor inteiro, usada só pelos repositórios.
export const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(montarUrl()),
})

// Nomes legíveis para os códigos de erro do Prisma que as regras precisam tratar.
const CODIGOS = {
  REPETIDO: 'P2002', // já existe um registro com este valor único
  EM_USO: 'P2003', // outro registro depende deste
  NAO_ENCONTRADO: 'P2025',
  TRAVADO: 'P2034', // duas transações esperavam uma pela outra; o banco desfez esta
}

export function ehErroPrisma(erro: unknown, tipo: keyof typeof CODIGOS) {
  return erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === CODIGOS[tipo]
} 

// Faz as gravações do mesmo usuário esperarem umas pelas outras até o fim da transação.
// Serve para regras que consultam antes de gravar, como "não pode sobrepor".
export async function travarUsuario(tx: Prisma.TransactionClient, usuarioId: number) {
  await tx.$queryRaw`SELECT id FROM usuario WHERE id = ${usuarioId} FOR UPDATE`
}

// Duas transações ao mesmo tempo podem travar uma à outra. O MySQL desfaz uma delas por
// inteiro, então é seguro tentar de novo. A espera aleatória evita novo encontro.
export async function transacao<T>(acao: () => Promise<T>, tentativas = 5): Promise<T> {
  try {
    return await acao()
  } catch (erro) {
    if (tentativas <= 1 || !ehErroPrisma(erro, 'TRAVADO')) throw erro
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 50))
    return transacao(acao, tentativas - 1)
  }
}
