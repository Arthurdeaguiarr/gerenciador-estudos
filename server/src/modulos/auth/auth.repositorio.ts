import { prisma } from '../../banco.js'

export function buscarPorEmail(email: string) {
  return prisma.usuario.findUnique({ where: { email } })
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
