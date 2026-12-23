import { prisma, transacao } from '../../banco.js'
import type { Prisma, TipoProposta } from '../../generated/prisma/client.js'
import type { Minutos, NovoBloco } from '../metas/metas.repositorio.js'

// Uma proposta nova recusa a anterior: só existe uma pendente por usuário.
export async function criar(
  usuarioId: number,
  dados: { tipo: TipoProposta; semanaInicio: Date; conteudo: Prisma.InputJsonValue },
) {
  const [, proposta] = await transacao(() => prisma.$transaction([
    prisma.proposta.updateMany({
      where: { usuarioId, status: 'PENDENTE' },
      data: { status: 'RECUSADA', respondidaEm: new Date() },
    }),
    prisma.proposta.create({ data: { ...dados, usuarioId } }),
  ]))
  return proposta
}

export function buscarPendente(usuarioId: number) {
  return prisma.proposta.findFirst({
    where: { usuarioId, status: 'PENDENTE' },
    orderBy: { id: 'desc' },
  })
}

export async function recusar(usuarioId: number, id: number) {
  const { count } = await prisma.proposta.updateMany({
    where: { id, usuarioId, status: 'PENDENTE' },
    data: { status: 'RECUSADA', respondidaEm: new Date() },
  })
  return count > 0
}

// Grava o plano e marca a proposta em uma transação: ou tudo vale, ou nada vale.
export function confirmar(
  usuarioId: number,
  id: number,
  semanaInicio: Date,
  agora: { data: Date; minuto: number },
  metas: (Minutos & { materiaId: number; blocos: NovoBloco[] })[],
) {
  return transacao(() => prisma.$transaction(async (tx) => {
    // Se dois cliques chegarem juntos, só um encontra a proposta pendente.
    const { count } = await tx.proposta.updateMany({
      where: { id, usuarioId, status: 'PENDENTE' },
      data: { status: 'CONFIRMADA', respondidaEm: new Date() },
    })
    if (count === 0) return false

    for (const { materiaId, blocos, ...minutos } of metas) {
      const chave = { materiaId, semanaInicio }
      // Zero minutos quer dizer que a matéria sai do plano desta semana.
      if (minutos.minutosTeoria + minutos.minutosPratica === 0) {
        await tx.metaSemanal.deleteMany({ where: chave })
        continue
      }

      const meta = await tx.metaSemanal.upsert({
        where: { materiaId_semanaInicio: chave },
        create: { ...chave, ...minutos },
        update: minutos,
      })
      await tx.blocoPlanejado.deleteMany({
        where: {
          metaId: meta.id,
          OR: [
            { data: { gt: agora.data } },
            { data: agora.data, inicioMinuto: { gte: agora.minuto } },
          ],
        },
      })
      await tx.blocoPlanejado.createMany({
        data: blocos.map((bloco) => ({ ...bloco, metaId: meta.id })),
      })
    }

    // No primeiro acesso, confirmar o plano libera o painel.
    await tx.perfilEstudo.updateMany({
      where: { usuarioId, configuradoEm: null },
      data: { configuradoEm: new Date() },
    })
    return true
  }))
}
