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
