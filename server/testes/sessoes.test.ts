import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { prisma } from '../src/banco.js'
import { criarMateria, entrarComo, limparBanco } from './ajudantes.js'

// Quarta, 23/12/2026, 12h em Brasília.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T15:00:00Z') })
  await limparBanco()
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => prisma.$disconnect())

const semana = '/api/sessoes?semana=2026-12-20'
const hora = (texto: string) => `2026-12-23T${texto}:00-03:00`

async function preparar() {
  const ana = await entrarComo('ana')
  const materia = await criarMateria(ana, 'React')
  const registrar = (inicio: string, fim: string) =>
    ana.post('/api/sessoes').send({ atividadeId: materia.teoria, inicio, fim })
  return { ana, materia, registrar }
}

test('registra, lista, edita e exclui', async () => {
  const { ana, materia, registrar } = await preparar()
  const criada = await registrar(hora('08:00'), hora('09:30'))
  expect(criada.status).toBe(201)
  expect(criada.body).toMatchObject({
    minutos: 90,
    materia: 'React',
    tipo: 'TEORIA',
    inicio: '2026-12-23T11:00:00.000Z', // salvo em UTC
  })

  const url = `/api/sessoes/${criada.body.id}`
  // Encurtar a própria sessão não conta como sobreposição.
  const editada = await ana.patch(url).send({ fim: hora('09:00'), atividadeId: materia.pratica })
  expect(editada.body).toMatchObject({ minutos: 60, tipo: 'PRATICA' })

  expect((await ana.get(semana)).body).toMatchObject({ sessoes: [{ minutos: 60 }], emAndamento: null })
  expect((await ana.delete(url)).status).toBe(204)
  expect((await ana.delete(url)).status).toBe(404)
})

test('recusa fim antes do início, futuro e sobreposição', async () => {
  const { ana, registrar } = await preparar()
  expect((await registrar(hora('09:00'), hora('09:00'))).status).toBe(400)
  expect((await registrar(hora('11:00'), hora('12:01'))).status).toBe(400)

  await registrar(hora('08:00'), hora('09:00')).expect(201)
  const sobreposta = await registrar(hora('08:59'), hora('10:00'))
  expect(sobreposta.status).toBe(409)
  expect(sobreposta.body.erro.codigo).toBe('SESSAO_SOBREPOSTA')
  expect((await registrar(hora('07:00'), hora('11:00'))).status).toBe(409)

  // Encostar pode, e outra pessoa pode estudar no mesmo horário.
  const seguinte = await registrar(hora('09:00'), hora('10:00'))
  expect(seguinte.status).toBe(201)
  expect((await ana.patch(`/api/sessoes/${seguinte.body.id}`).send({ inicio: hora('08:30') })).status).toBe(409)
  const bia = await entrarComo('bia')
  const outra = await criarMateria(bia, 'React')
  await bia
    .post('/api/sessoes')
    .send({ atividadeId: outra.teoria, inicio: hora('08:00'), fim: hora('09:00') })
    .expect(201)
})

test('dois registros simultâneos no mesmo horário: só um passa', async () => {
  const { registrar } = await preparar()
  const respostas = await Promise.all([1, 2, 3].map(() => registrar(hora('08:00'), hora('09:00'))))
  expect(respostas.map((r) => r.status).sort()).toEqual([201, 409, 409])
})

test('cronômetro: inicia, bloqueia outro, encerra uma vez', async () => {
  const { ana, materia, registrar } = await preparar()
  const iniciar = () => ana.post('/api/sessoes/cronometro').send({ atividadeId: materia.pratica })
  const { body: aberta } = await iniciar().expect(201)
  expect(aberta).toMatchObject({ fim: null, minutos: null })
  expect((await iniciar()).status).toBe(409)
  expect((await ana.get(semana)).body).toMatchObject({ sessoes: [], emAndamento: { id: aberta.id } })

  vi.setSystemTime(new Date('2026-12-23T15:25:30Z'))
  expect((await registrar(hora('12:10'), hora('12:20'))).status).toBe(409)
  await registrar(hora('11:00'), hora('12:00')).expect(201) // antes do cronômetro

  const encerrar = () => ana.post(`/api/sessoes/${aberta.id}/encerrar`)
  expect((await encerrar()).body.minutos).toBe(25)
  expect((await encerrar()).status).toBe(409)
  // Parou às 12:25:30; começar às 12:25 não é barrado por causa dos segundos.
  vi.setSystemTime(new Date('2026-12-23T16:00:00Z'))
  await registrar(hora('12:25'), hora('12:40')).expect(201)
})

test('iniciar e encerrar sem querer não conta como dia de estudo', async () => {
  const { ana, materia } = await preparar()
  const { body } = await ana.post('/api/sessoes/cronometro').send({ atividadeId: materia.teoria })
  await ana.post(`/api/sessoes/${body.id}/encerrar`).expect(200)
  expect((await ana.get('/api/dashboard')).body).toMatchObject({ dias: [], semanasSeguidas: 0 })
})

test('a sessão que atravessa a meia-noite de sábado fica na semana em que começou', async () => {
  const { ana, registrar } = await preparar()
  // Sábado 23h30 a domingo 0h30: em UTC, as duas pontas já são domingo.
  await registrar('2026-12-19T23:30:00-03:00', '2026-12-20T00:30:00-03:00').expect(201)
  expect((await ana.get(semana)).body.sessoes).toHaveLength(0)
  expect((await ana.get('/api/sessoes?semana=2026-12-13')).body.sessoes).toHaveLength(1)
})

test('ninguém usa nem altera o que é de outra pessoa', async () => {
  const { materia, registrar } = await preparar()
  const { body: sessao } = await registrar(hora('08:00'), hora('09:00'))
  const bia = await entrarComo('bia')

  expect((await bia.get(semana)).body.sessoes).toEqual([])
  expect((await bia.patch(`/api/sessoes/${sessao.id}`).send({ fim: hora('08:30') })).status).toBe(404)
  expect((await bia.delete(`/api/sessoes/${sessao.id}`)).status).toBe(404)
  expect((await bia.post(`/api/sessoes/${sessao.id}/encerrar`)).status).toBe(404)
  expect((await bia.post('/api/sessoes/cronometro').send({ atividadeId: materia.teoria })).status).toBe(404)
})

test('matéria arquivada não recebe estudo novo', async () => {
  const { ana, materia, registrar } = await preparar()
  await ana.patch(`/api/materias/${materia.id}`).send({ arquivada: true })
  expect((await registrar(hora('08:00'), hora('09:00'))).body.erro.codigo).toBe('MATERIA_ARQUIVADA')
})
