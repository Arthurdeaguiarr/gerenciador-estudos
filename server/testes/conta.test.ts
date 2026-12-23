import request from 'supertest'
import { afterAll, beforeEach, expect, test } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/banco.js'
import { criarMateria, entrarComo, limparBanco } from './ajudantes.js'

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

const senhaAtual = 'senha-de-teste'

test('altera nome, e-mail e senha, sempre com a senha atual', async () => {
  const ana = await entrarComo('ana')
  await entrarComo('bia')
  const alterar = (dados: object) => ana.patch('/api/usuario').send(dados)

  expect((await alterar({ nome: 'Ana', senhaAtual: 'errada' })).body.erro.codigo).toBe('SENHA_INCORRETA')
  expect((await alterar({ nome: 'Ana' })).status).toBe(400)
  expect((await alterar({ email: 'bia@example.com', senhaAtual })).status).toBe(409)
  expect((await alterar({ nome: 'Ana Lima', senhaAtual })).body).toMatchObject({
    nome: 'Ana Lima',
    email: 'ana@example.com',
  })

  await alterar({ novaSenha: 'outra-senha', senhaAtual }).expect(200)
  const entrar = (senha: string) =>
    request(app).post('/api/auth/login').send({ email: 'ana@example.com', senha })
  expect((await entrar(senhaAtual)).status).toBe(401)
  expect((await entrar('outra-senha')).status).toBe(200)
})

test('excluir a conta apaga os dados dela e só os dela', async () => {
  const ana = await entrarComo('ana')
  const bia = await entrarComo('bia')
  for (const pessoa of [ana, bia]) {
    const { teoria } = await criarMateria(pessoa, 'React')
    await pessoa
      .post('/api/sessoes')
      .send({ atividadeId: teoria, inicio: '2026-12-01T10:00:00Z', fim: '2026-12-01T11:00:00Z' })
      .expect(201)
  }

  expect((await ana.delete('/api/usuario').send({ senhaAtual: 'errada' })).status).toBe(400)
  expect((await ana.delete('/api/usuario').send({ senhaAtual })).status).toBe(204)
  expect((await ana.get('/api/usuario')).status).toBe(401)
  expect(await prisma.usuario.count()).toBe(1)
  expect(await prisma.sessaoEstudo.count()).toBe(1)
})
