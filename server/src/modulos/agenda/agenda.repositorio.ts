import { prisma, transacao } from '../../banco.js'
import type { Intervalo } from '../../dominio/horarios.js'

export type Horario = Intervalo & { diaSemana: number }

export function listarDisponibilidade(usuarioId: number) {
  return prisma.disponibilidade.findMany({
    where: { usuarioId },
    select: { diaSemana: true, inicioMinuto: true, fimMinuto: true },
    orderBy: [{ diaSemana: 'asc' }, { inicioMinuto: 'asc' }],
  })
}

// Em uma transação: se a gravação falhar, a grade antiga continua lá.
export async function substituirDisponibilidade(usuarioId: number, horarios: Horario[]) {
  await transacao(() => prisma.$transaction([
    prisma.disponibilidade.deleteMany({ where: { usuarioId } }),
    prisma.disponibilidade.createMany({
      data: horarios.map((horario) => ({ ...horario, usuarioId })),
    }),
  ]))
}

export function listarIndisponibilidades(usuarioId: number, inicio: Date, fim?: Date) {
  return prisma.indisponibilidade.findMany({
    where: { usuarioId, data: { gte: inicio, lte: fim } },
    select: { id: true, data: true, inicioMinuto: true, fimMinuto: true },
    orderBy: [{ data: 'asc' }, { inicioMinuto: 'asc' }],
  })
}

export function criarIndisponibilidade(usuarioId: number, dados: Intervalo & { data: Date }) {
  return prisma.indisponibilidade.create({
    data: { ...dados, usuarioId },
    select: { id: true, data: true, inicioMinuto: true, fimMinuto: true },
  })
}

export async function excluirIndisponibilidade(usuarioId: number, id: number) {
  const { count } = await prisma.indisponibilidade.deleteMany({ where: { id, usuarioId } })
  return count > 0
}
