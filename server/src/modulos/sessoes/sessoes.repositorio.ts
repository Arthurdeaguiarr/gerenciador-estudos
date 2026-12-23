import { prisma, transacao, travarUsuario } from '../../banco.js'
import { minutoCheio } from '../../dominio/progresso.js'
import type { Prisma } from '../../generated/prisma/client.js'

const camposSessao = {
  id: true,
  inicio: true,
  fim: true,
  atividade: {
    select: { id: true, nome: true, tipo: true, materia: { select: { id: true, nome: true } } },
  },
} satisfies Prisma.SessaoEstudoSelect

const doUsuario = (usuarioId: number) => ({ atividade: { materia: { usuarioId } } })

// Pelo início: a sessão que atravessa a meia-noite de sábado fica na semana em que começou.
export function listar(usuarioId: number, desde: Date, antesDe: Date) {
  return prisma.sessaoEstudo.findMany({
    where: { ...doUsuario(usuarioId), inicio: { gte: desde, lt: antesDe } },
    select: camposSessao,
    orderBy: { inicio: 'desc' },
  })
}

export function buscarEmAndamento(usuarioId: number) {
  return prisma.sessaoEstudo.findFirst({
    where: { ...doUsuario(usuarioId), fim: null },
    select: camposSessao,
  })
}

export function buscar(usuarioId: number, id: number) {
  return prisma.sessaoEstudo.findUnique({
    where: { id, ...doUsuario(usuarioId) },
    select: camposSessao,
  })
}

export function buscarAtividade(usuarioId: number, id: number) {
  return prisma.atividade.findUnique({
    where: { id, materia: { usuarioId } },
    select: { materia: { select: { arquivadaEm: true } } },
  })
}

type DadosSessao = { atividadeId: number; inicio: Date; fim: Date | null }

// Cria ou altera a sessão, ou devolve a que está no mesmo horário, sem gravar nada.
// A consulta e a gravação ficam na mesma transação para dois cliques não passarem juntos.
export async function salvar(usuarioId: number, dados: DadosSessao, id?: number) {
  return transacao(() => prisma.$transaction(async (tx) => {
    await travarUsuario(tx, usuarioId)

    const umMinutoDepois = new Date(minutoCheio(dados.inicio).getTime() + 60_000)
    const sobreposta = await tx.sessaoEstudo.findFirst({
      where: {
        ...doUsuario(usuarioId),
        id: { not: id },
        // Sem fim (cronômetro), a sessão ocupa tudo dali em diante.
        inicio: dados.fim ? { lt: minutoCheio(dados.fim) } : undefined,
        OR: [{ fim: null }, { fim: { gte: umMinutoDepois } }],
      },
      select: camposSessao,
    })
    if (sobreposta) return { sobreposta }

    const sessao = id
      ? await tx.sessaoEstudo.update({ where: { id }, data: dados, select: camposSessao })
      : await tx.sessaoEstudo.create({ data: dados, select: camposSessao })
    return { sessao }
  }))
}

// O filtro por fim vazio impede encerrar a mesma sessão duas vezes.
export async function encerrar(usuarioId: number, id: number, fim: Date) {
  const { count } = await prisma.sessaoEstudo.updateMany({
    where: { id, fim: null, ...doUsuario(usuarioId) },
    data: { fim },
  })
  return count > 0
}

export async function excluir(usuarioId: number, id: number) {
  const { count } = await prisma.sessaoEstudo.deleteMany({ where: { id, ...doUsuario(usuarioId) } })
  return count > 0
}
