import request from 'supertest'
import { expect, test } from 'vitest'
import { app } from '../src/app.js'

// Fica em arquivo próprio porque cada arquivo começa com a contagem zerada.
test('a 11ª tentativa de login com falha responde 429', async () => {
  const tentar = () => request(app).post('/api/auth/login').send({ email: 'x', senha: 'y' })

  for (let i = 0; i < 10; i++) {
    expect((await tentar()).status).toBe(400)
  }

  const bloqueada = await tentar()
  expect(bloqueada.status).toBe(429)
  expect(bloqueada.body.erro.codigo).toBe('MUITAS_TENTATIVAS')
})
