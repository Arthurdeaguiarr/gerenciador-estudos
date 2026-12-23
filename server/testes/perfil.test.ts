import { afterAll, beforeEach, expect, test } from 'vitest'
import { prisma } from '../src/banco.js'
import { entrarComo, limparBanco } from './ajudantes.js'

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

const respostas = {
  objetivo: 'Conseguir um estágio',
  percentualPratica: 60,
  prazoData: '2027-03-01',
  prazoDescricao: 'Inscrição',
}

test('salva, altera e devolve as respostas iniciais', async () => {
  const ana = await entrarComo('ana')
  expect((await ana.get('/api/perfil')).body).toBeNull()

  await ana.put('/api/perfil').send(respostas).expect(200)
  expect((await ana.get('/api/perfil')).body).toEqual({ ...respostas, configurado: false })

  const semPrazo = { ...respostas, prazoData: null, prazoDescricao: null }
  expect((await ana.put('/api/perfil').send(semPrazo)).body).toMatchObject(semPrazo)
  expect((await ana.put('/api/perfil').send({ ...respostas, percentualPratica: 101 })).status).toBe(400)
  expect((await ana.put('/api/perfil').send({ ...respostas, prazoData: '2027-02-30' })).status).toBe(400)
})

test('o painel só é liberado com respostas e uma meta', async () => {
  const ana = await entrarComo('ana')
  const concluir = () => ana.post('/api/configuracao/concluir')
  expect((await concluir()).status).toBe(409)

  await ana.put('/api/perfil').send(respostas)
  expect((await concluir()).body.erro.codigo).toBe('CONFIGURACAO_INCOMPLETA')

  const { body: materia } = await ana.post('/api/materias').send({ nome: 'React' })
  await ana
    .post('/api/metas')
    .send({ materiaId: materia.id, semanaInicio: '2026-12-20', minutosTeoria: 60, minutosPratica: 0 })
    .expect(201)
  expect((await concluir()).body.configurado).toBe(true)

  // Rever as respostas depois não bloqueia o painel de novo.
  expect((await ana.put('/api/perfil').send(respostas)).body.configurado).toBe(true)
})
