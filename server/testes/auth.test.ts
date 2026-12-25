import request from 'supertest'
import { afterAll, beforeEach, expect, test } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/banco.js'
import { limparBanco } from './ajudantes.js'

const ana = { nome: 'Ana', email: 'ana@example.com', senha: 'senha-da-ana' }

beforeEach(limparBanco)

afterAll(async () => {
  await prisma.$disconnect()
})

test('cadastro cria a conta, já entra e guarda só o hash da senha', async () => {
  const navegador = request.agent(app) // guarda os cookies, como um navegador
  const resposta = await navegador.post('/api/auth/cadastro').send(ana)

  expect(resposta.status).toBe(201)
  expect(resposta.body).toEqual({ id: expect.any(Number), nome: 'Ana', email: 'ana@example.com' })
  expect(resposta.headers['set-cookie']?.[0]).toMatch(/HttpOnly; SameSite=Lax/)

  const salvo = await prisma.usuario.findUniqueOrThrow({ where: { email: ana.email } })
  expect(salvo.senhaHash).toMatch(/^\$2/)

  expect((await navegador.get('/api/usuario')).body.nome).toBe('Ana')
  expect((await navegador.get('/api/nao-existe')).status).toBe(404)
})

test('e-mail repetido responde 409, mesmo com maiúsculas diferentes', async () => {
  await request(app).post('/api/auth/cadastro').send(ana)
  const resposta = await request(app)
    .post('/api/auth/cadastro')
    .send({ ...ana, email: ' ANA@example.com ' })

  expect(resposta.status).toBe(409)
  expect(resposta.body.erro.codigo).toBe('EMAIL_EM_USO')
})

test.each([
  ['nome vazio', { ...ana, nome: '  ' }, 'Informe seu nome.'],
  ['e-mail inválido', { ...ana, email: 'ana' }, 'Informe um e-mail válido.'],
  ['senha curta', { ...ana, senha: '1234567' }, 'A senha precisa ter pelo menos 8 caracteres.'],
  ['senha acima de 72 bytes', { ...ana, senha: 'é'.repeat(37) }, 'A senha é longa demais.'],
])('cadastro com %s responde 400', async (_caso, dados, mensagem) => {
  const resposta = await request(app).post('/api/auth/cadastro').send(dados)

  expect(resposta.status).toBe(400)
  expect(resposta.body.erro.mensagem).toBe(mensagem)
})

test('login e logout', async () => {
  await request(app).post('/api/auth/cadastro').send(ana)
  const navegador = request.agent(app)

  const login = await navegador.post('/api/auth/login').send({ email: ana.email, senha: ana.senha })
  expect(login.status).toBe(200)
  expect(login.body).not.toHaveProperty('senhaHash')
  expect((await navegador.get('/api/usuario')).status).toBe(200)

  expect((await navegador.post('/api/auth/logout')).status).toBe(204)
  expect((await navegador.get('/api/usuario')).status).toBe(401)
})

test('trocar a senha derruba os outros aparelhos e mantém este', async () => {
  const celular = request.agent(app)
  const computador = request.agent(app)
  await celular.post('/api/auth/cadastro').send(ana)
  await computador.post('/api/auth/login').send({ email: ana.email, senha: ana.senha }).expect(200)

  await computador.patch('/api/usuario').send({ novaSenha: 'outra-senha-boa', senhaAtual: ana.senha }).expect(200)
  expect((await computador.get('/api/materias')).status).toBe(200)
  expect((await celular.get('/api/materias')).status).toBe(401)
})

test('senha errada e e-mail inexistente dão a mesma resposta', async () => {
  await request(app).post('/api/auth/cadastro').send(ana)
  const senhaErrada = await request(app)
    .post('/api/auth/login')
    .send({ email: ana.email, senha: 'outra-senha' })
  const semConta = await request(app)
    .post('/api/auth/login')
    .send({ email: 'ninguem@example.com', senha: 'outra-senha' })

  expect(senhaErrada.status).toBe(401)
  expect(semConta.status).toBe(401)
  expect(semConta.body).toEqual(senhaErrada.body)
})

test('token adulterado ou de conta excluída responde 401', async () => {
  const adulterado = await request(app).get('/api/usuario').set('Cookie', 'sessao=abc.def.ghi')
  expect(adulterado.status).toBe(401)

  const navegador = request.agent(app)
  await navegador.post('/api/auth/cadastro').send(ana)
  await prisma.usuario.deleteMany()
  expect((await navegador.get('/api/usuario')).status).toBe(401)
  expect((await navegador.post('/api/materias').send({ nome: 'React' })).status).toBe(401)
})
