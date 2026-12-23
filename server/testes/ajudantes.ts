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

// Cria uma matéria com uma atividade de cada tipo.
export async function criarMateria(navegador: Awaited<ReturnType<typeof entrarComo>>, nome: string) {
  const { body: materia } = await navegador.post('/api/materias').send({ nome }).expect(201)
  const criar = async (tipo: string) => {
    const url = `/api/materias/${materia.id}/atividades`
    const { body } = await navegador.post(url).send({ nome: tipo, tipo }).expect(201)
    return body.id as number
  }
  return { id: materia.id as number, teoria: await criar('TEORIA'), pratica: await criar('PRATICA') }
}
