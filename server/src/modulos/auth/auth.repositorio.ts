import { prisma, transacao } from '../../banco.js'

export function buscarPorEmail(email: string) {
  return prisma.usuario.findUnique({ where: { email } })
}

export function buscarComSenha(id: number) {
  return prisma.usuario.findUnique({ where: { id } })
}

export function atualizar(id: number, dados: { nome?: string; email?: string; senhaHash?: string }) {
  return prisma.usuario.update({
    where: { id },
    data: dados,
    select: { id: true, nome: true, email: true },
  })
}

// As sessões saem primeiro porque o banco impede excluir uma atividade com sessões.
// O resto sai em cascata.
export async function excluir(id: number) {
  await transacao(() => prisma.$transaction([
    prisma.sessaoEstudo.deleteMany({ where: { atividade: { materia: { usuarioId: id } } } }),
    prisma.usuario.delete({ where: { id } }),
  ]))
}

// O select deixa a senha de fora: o que sai daqui pode ir para o navegador.
export function buscarPorId(id: number) {
  return prisma.usuario.findUnique({
    where: { id },
    select: { id: true, nome: true, email: true },
  })
}

export function criar(dados: { nome: string; email: string; senhaHash: string }) {
  return prisma.usuario.create({
    data: dados,
    select: { id: true, nome: true, email: true },
  })
}
