import request from 'supertest'
import { expect, test } from 'vitest'
import { app } from '../src/app.js'

test('rota desconhecida sem login responde 401 no formato único de erro', async () => {
  const resposta = await request(app).get('/api/nao-existe')

  expect(resposta.status).toBe(401)
  expect(resposta.body).toEqual({
    erro: { codigo: 'NAO_AUTENTICADO', mensagem: 'Entre na sua conta para continuar.' },
  })
})

test('JSON malformado responde 400', async () => {
  const resposta = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{ "nome": ')

  expect(resposta.status).toBe(400)
  expect(resposta.body.erro.codigo).toBe('DADOS_INVALIDOS')
})

test('corpo grande demais responde 413, e não erro do servidor', async () => {
  const grande = await request(app).post('/api/auth/login').send({ email: 'x'.repeat(200_000) })
  expect(grande.status).toBe(413)
  expect(grande.body.erro.codigo).toBe('DADOS_INVALIDOS')
})

test('as respostas levam os cabeçalhos de segurança', async () => {
  const { headers } = await request(app).get('/api/usuario')
  expect(headers['content-security-policy']).toContain("script-src 'self'")
  expect(headers['strict-transport-security']).toBeDefined()
  expect(headers['x-powered-by']).toBeUndefined()
})
