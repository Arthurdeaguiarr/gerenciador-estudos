import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { prisma } from '../src/banco.js'
import { criarMateria, entrarComo, limparBanco } from './ajudantes.js'

beforeEach(async () => {
  // Quarta, 23/12/2026, 12h em Brasília.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T15:00:00Z') })
  await limparBanco()
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => prisma.$disconnect())

test('soma o tempo e as metas por semana e por matéria, só do próprio usuário', async () => {
  const ana = await entrarComo('ana')
  const react = await criarMateria(ana, 'React')
  const logica = await criarMateria(ana, 'Lógica')
  const estudar = (atividadeId: number, inicio: string, fim: string) =>
    ana
      .post('/api/sessoes')
      .send({ atividadeId, inicio: `${inicio}:00-03:00`, fim: `${fim}:00-03:00` })
      .expect(201)
  const planejar = (materiaId: number, semanaInicio: string) =>
    ana
      .post('/api/metas')
      .send({ materiaId, semanaInicio, minutosTeoria: 30, minutosPratica: 30 })
      .expect(201)

  await planejar(react.id, '2026-12-20')
  await planejar(logica.id, '2026-12-20')
  await estudar(react.pratica, '2026-12-21T08:00', '2026-12-21T09:00')
  await estudar(logica.teoria, '2026-12-21T10:00', '2026-12-21T10:20')
  // Sábado às 23h em Brasília já é domingo em UTC, mas conta na semana de 13/12.
  await estudar(react.teoria, '2026-12-19T23:00', '2026-12-19T23:45')
  // Fora do período de duas semanas; só entra na sequência.
  await estudar(react.teoria, '2026-12-10T08:00', '2026-12-10T09:00')

  const { body } = await ana.get('/api/dashboard?semanas=2').expect(200)
  expect(body).toEqual({
    inicio: '2026-12-13',
    semanasSeguidas: 3,
    semanas: [
      { inicio: '2026-12-13', minutosTeoria: 45, minutosPratica: 0, minutosPlanejados: 0, diasEstudados: 1, metas: 0, alcancadas: 0 },
      { inicio: '2026-12-20', minutosTeoria: 20, minutosPratica: 60, minutosPlanejados: 120, diasEstudados: 1, metas: 2, alcancadas: 1 },
    ],
    dias: [
      { data: '2026-12-19', minutos: 45 },
      { data: '2026-12-21', minutos: 80 },
    ],
    materias: [
      { materiaId: react.id, materia: 'React', minutosTeoria: 45, minutosPratica: 60, metas: 1, alcancadas: 1 },
      { materiaId: logica.id, materia: 'Lógica', minutosTeoria: 20, minutosPratica: 0, metas: 1, alcancadas: 0 },
    ],
  })

  const bia = await entrarComo('bia')
  expect((await bia.get('/api/dashboard')).body).toMatchObject({ semanasSeguidas: 0, materias: [] })
  expect((await bia.get('/api/dashboard')).body.semanas).toHaveLength(12)
  expect((await bia.get('/api/dashboard?semanas=500')).status).toBe(400)
})
