import request from 'supertest'
import { app } from '../src/app.js'
import { prisma } from '../src/banco.js'

// Mesma ordem da exclusão de conta: as sessões primeiro, o resto sai em cascata.
export async function limparBanco() {
  await prisma.sessaoEstudo.deleteMany()
  await prisma.usuario.deleteMany()
}

// Cadastra alguém e devolve um "navegador" já logado.
export async function entrarComo(nome: string) {
  const navegador = request.agent(app)
  await navegador
    .post('/api/auth/cadastro')
    .send({ nome, email: `${nome}@example.com`, senha: 'senha-de-teste' })
    .expect(201)
  return navegador
}
