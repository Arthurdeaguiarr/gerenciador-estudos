import { prisma } from '../../banco.js'

export type Respostas = {
  objetivo: string
  percentualPratica: number
  prazoData: Date | null
  prazoDescricao: string | null
}

export function buscar(usuarioId: number) {
  return prisma.perfilEstudo.findUnique({ where: { usuarioId } })
}

// upsert = cria se não existe, atualiza se existe. Não mexe em configuradoEm.
export function salvar(usuarioId: number, respostas: Respostas) {
  return prisma.perfilEstudo.upsert({
    where: { usuarioId },
    create: { ...respostas, usuarioId },
    update: respostas,
  })
}

export function contarMetas(usuarioId: number) {
  return prisma.metaSemanal.count({ where: { materia: { usuarioId } } })
}

// O filtro por null preserva a data da primeira vez se a chamada se repetir.
export async function marcarConfigurado(usuarioId: number) {
  await prisma.perfilEstudo.updateMany({
    where: { usuarioId, configuradoEm: null },
    data: { configuradoEm: new Date() },
  })
}
