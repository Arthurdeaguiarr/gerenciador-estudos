import { prisma } from '../../banco.js'
import type { TipoAtividade } from '../../generated/prisma/client.js'

// Toda consulta leva o usuarioId: a matéria de outra pessoa simplesmente não é encontrada.

const camposAtividade = { id: true, nome: true, tipo: true } as const
const camposMateria = {
  id: true,
  nome: true,
  arquivadaEm: true,
  atividades: { select: camposAtividade, orderBy: { nome: 'asc' } },
} as const

export function listar(usuarioId: number) {
  return prisma.materia.findMany({
    where: { usuarioId },
    select: camposMateria,
    orderBy: { nome: 'asc' },
  })
}

export function buscarPorNome(usuarioId: number, nome: string) {
  return prisma.materia.findUnique({ where: { usuarioId_nome: { usuarioId, nome } } })
}

export function criar(usuarioId: number, nome: string) {
  return prisma.materia.create({ data: { usuarioId, nome }, select: camposMateria })
}

// No Prisma, um campo undefined não é alterado; null apaga o valor.
export function atualizar(
  usuarioId: number,
  id: number,
  dados: { nome?: string; arquivadaEm?: Date | null },
) {
  return prisma.materia.update({ where: { id, usuarioId }, data: dados, select: camposMateria })
}

// Uma matéria arquivada sai dos próximos dias do plano, e o horário dela fica livre.
export async function excluirBlocosFuturos(
  usuarioId: number,
  materiaId: number,
  agora: { data: Date; minuto: number },
) {
  await prisma.blocoPlanejado.deleteMany({
    where: {
      meta: { materiaId, materia: { usuarioId } },
      OR: [{ data: { gt: agora.data } }, { data: agora.data, inicioMinuto: { gte: agora.minuto } }],
    },
  })
}

export function criarAtividade(
  usuarioId: number,
  materiaId: number,
  dados: { nome: string; tipo: TipoAtividade },
) {
  return prisma.atividade.create({
    data: { ...dados, materia: { connect: { id: materiaId, usuarioId } } },
    select: camposAtividade,
  })
}

export function buscarAtividade(usuarioId: number, id: number) {
  return prisma.atividade.findUnique({
    where: { id, materia: { usuarioId } },
    select: { tipo: true, _count: { select: { sessoes: true } } },
  })
}

export function atualizarAtividade(
  usuarioId: number,
  id: number,
  dados: { nome?: string; tipo?: TipoAtividade },
) {
  return prisma.atividade.update({
    where: { id, materia: { usuarioId } },
    data: dados,
    select: camposAtividade,
  })
}

export async function excluirAtividade(usuarioId: number, id: number) {
  await prisma.atividade.delete({ where: { id, materia: { usuarioId } } })
}
