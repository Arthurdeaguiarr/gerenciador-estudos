import { prisma, transacao, travarUsuario } from '../../banco.js'
import type { Prisma, TipoAtividade } from '../../generated/prisma/client.js'

export type Minutos = { minutosTeoria: number; minutosPratica: number }
export type NovoBloco = {
  data: Date
  inicioMinuto: number
  fimMinuto: number
  tipo: TipoAtividade
}

const camposMeta = {
  id: true,
  materiaId: true,
  semanaInicio: true,
  minutosTeoria: true,
  minutosPratica: true,
  materia: { select: { nome: true } },
  blocos: {
    select: { id: true, data: true, inicioMinuto: true, fimMinuto: true, tipo: true },
    orderBy: [{ data: 'asc' }, { inicioMinuto: 'asc' }],
  },
} satisfies Prisma.MetaSemanalSelect

export function listarDaSemana(usuarioId: number, semanaInicio: Date) {
  return prisma.metaSemanal.findMany({
    where: { semanaInicio, materia: { usuarioId } },
    select: camposMeta,
    orderBy: { materia: { nome: 'asc' } },
  })
}

export function buscar(usuarioId: number, id: number) {
  return prisma.metaSemanal.findUnique({
    where: { id, materia: { usuarioId } },
    select: camposMeta,
  })
}

export function buscarMateria(usuarioId: number, id: number) {
  return prisma.materia.findUnique({ where: { id, usuarioId } })
}

// Quem chama já conferiu que a matéria é do usuário.
export function criar(materiaId: number, semanaInicio: Date, minutos: Minutos) {
  return prisma.metaSemanal.create({
    data: { ...minutos, materiaId, semanaInicio },
    select: camposMeta,
  })
}

export function atualizar(usuarioId: number, id: number, minutos: Minutos) {
  return prisma.metaSemanal.update({
    where: { id, materia: { usuarioId } },
    data: minutos,
    select: camposMeta,
  })
}

export async function excluir(usuarioId: number, id: number) {
  await prisma.metaSemanal.delete({ where: { id, materia: { usuarioId } } })
}

// "Futuro" é o que começa a partir de agora. O resto da meta não é tocado.
export async function substituirBlocosFuturos(
  usuarioId: number,
  metaId: number,
  agora: { data: Date; minuto: number },
  blocos: NovoBloco[],
) {
  await transacao(() => prisma.$transaction([
    prisma.blocoPlanejado.deleteMany({
      where: {
        metaId,
        meta: { materia: { usuarioId } },
        OR: [
          { data: { gt: agora.data } },
          { data: agora.data, inicioMinuto: { gte: agora.minuto } },
        ],
      },
    }),
    prisma.blocoPlanejado.createMany({ data: blocos.map((bloco) => ({ ...bloco, metaId })) }),
  ]))
}

// A semana mais recente, antes desta, que tem metas de matérias ativas.
export function buscarUltimaSemana(usuarioId: number, antesDe: Date) {
  return prisma.metaSemanal.findFirst({
    where: { semanaInicio: { lt: antesDe }, materia: { usuarioId, arquivadaEm: null } },
    orderBy: { semanaInicio: 'desc' },
    select: { semanaInicio: true },
  })
}

export function listarAtivasDaSemana(usuarioId: number, semanaInicio: Date) {
  return prisma.metaSemanal.findMany({
    where: { semanaInicio, materia: { usuarioId, arquivadaEm: null } },
    select: camposMeta,
  })
}

export async function copiarPlano(
  usuarioId: number,
  semanaInicio: Date,
  metas: (Minutos & { materiaId: number; blocos: NovoBloco[] })[],
) {
  await transacao(() => prisma.$transaction(async (tx) => {
    // Com o usuário travado, uma segunda chamada simultânea espera a primeira e
    // depois encontra a semana preenchida.
    await travarUsuario(tx, usuarioId)
    const existentes = await tx.metaSemanal.count({
      where: { semanaInicio, materia: { usuarioId } },
    })
    if (existentes > 0) return

    for (const { blocos, ...meta } of metas) {
      await tx.metaSemanal.create({ data: { ...meta, semanaInicio, blocos: { create: blocos } } })
    }
  }))
}

export function listarDesde(usuarioId: number, inicio: Date, antesDe: Date) {
  return prisma.metaSemanal.findMany({
    where: { semanaInicio: { gte: inicio, lt: antesDe }, materia: { usuarioId } },
    select: {
      semanaInicio: true,
      materiaId: true,
      minutosTeoria: true,
      minutosPratica: true,
      materia: { select: { nome: true } },
    },
  })
}
