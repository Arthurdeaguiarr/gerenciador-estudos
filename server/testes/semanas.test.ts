import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { prisma } from '../src/banco.js'
import { criarMateria, entrarComo, limparBanco } from './ajudantes.js'

// Quarta, 16/12/2026, 12h em Brasília. Os testes avançam para a semana seguinte.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T15:00:00Z') })
  await limparBanco()
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => prisma.$disconnect())

const passada = '2026-12-13'
const atual = '2026-12-20'
const avancar = () => vi.setSystemTime(new Date('2026-12-21T15:00:00Z'))
const preparar = `/api/semanas/${atual}/preparar`

async function montar() {
  const ana = await entrarComo('ana')
  const react = await criarMateria(ana, 'React')
  const logica = await criarMateria(ana, 'Lógica')
  // Quinta e sexta, 8h às 10h.
  await ana.put('/api/disponibilidade').send([
    { diaSemana: 5, inicioMinuto: 480, fimMinuto: 600 },
    { diaSemana: 6, inicioMinuto: 480, fimMinuto: 600 },
  ])
  const criarMeta = async (materiaId: number, data: string) => {
    const { body: meta } = await ana
      .post('/api/metas')
      .send({ materiaId, semanaInicio: passada, minutosTeoria: 60, minutosPratica: 60 })
      .expect(201)
    const bloco = { data, inicioMinuto: 480, fimMinuto: 540, tipo: 'TEORIA' }
    await ana.put(`/api/metas/${meta.id}/blocos`).send([bloco]).expect(200)
  }
  await criarMeta(react.id, '2026-12-17')
  await criarMeta(logica.id, '2026-12-18')
  return { ana, react, logica }
}

test('o painel compara planejado e realizado', async () => {
  const { ana, react, logica } = await montar()
  const estudar = (atividadeId: number, inicio: string, fim: string) =>
    ana
      .post('/api/sessoes')
      .send({ atividadeId, inicio: `2026-12-15T${inicio}:00-03:00`, fim: `2026-12-15T${fim}:00-03:00` })
      .expect(201)
  await estudar(react.teoria, '08:00', '09:30')
  await estudar(react.pratica, '10:00', '10:30')
  await estudar(logica.teoria, '14:00', '14:30')
  const ingles = await criarMateria(ana, 'Inglês')
  await estudar(ingles.pratica, '16:00', '16:20')

  const { body } = await ana.get(`/api/semanas/${passada}`)
  expect(body.metas).toMatchObject([
    { materia: 'Lógica', realizadoTeoria: 30, realizadoPratica: 0, alcancada: false },
    { materia: 'React', realizadoTeoria: 90, realizadoPratica: 30, alcancada: true },
  ])
  expect(body.semMeta).toMatchObject([{ materia: 'Inglês', realizadoPratica: 20 }])

  avancar()
  expect((await ana.get('/api/semanas')).body).toEqual({
    semanasSeguidas: 1,
    semanas: [
      { inicio: passada, minutosPlanejados: 240, minutosRealizados: 170, diasEstudados: 1, metas: 2, alcancadas: 1 },
    ],
  })
})

test('a semana nova copia o plano uma vez, sem arquivadas nem horários perdidos', async () => {
  const { ana, react, logica } = await montar()
  const ingles = await criarMateria(ana, 'Inglês')
  await ana
    .post('/api/metas')
    .send({ materiaId: ingles.id, semanaInicio: passada, minutosTeoria: 30, minutosPratica: 0 })
  await ana.patch(`/api/materias/${ingles.id}`).send({ arquivada: true })

  avancar()
  // Perdeu a quinta, dia do bloco de React.
  await ana
    .post('/api/indisponibilidades')
    .send({ data: '2026-12-24', inicioMinuto: 0, fimMinuto: 1440 })
    .expect(201)

  await Promise.all([ana.post(preparar), ana.post(preparar)]) // duas abas abertas
  const { body } = await ana.post(preparar)
  expect(body.metas).toMatchObject([
    { materiaId: logica.id, minutosTeoria: 60, blocos: [{ data: '2026-12-25', inicioMinuto: 480 }] },
    { materiaId: react.id, minutosPratica: 60, blocos: [] },
  ])
  expect((await ana.post(`/api/semanas/${passada}/preparar`)).status).toBe(400)
})

test('um plano já feito para a semana não é trocado', async () => {
  const { ana, react } = await montar()
  await ana
    .post('/api/metas')
    .send({ materiaId: react.id, semanaInicio: atual, minutosTeoria: 15, minutosPratica: 0 })
  avancar()
  const { body } = await ana.post(preparar)
  expect(body.metas).toMatchObject([{ materiaId: react.id, minutosTeoria: 15 }])
})

test('imprevisto marca o bloco como indisponível, e dá para desfazer', async () => {
  const { ana } = await montar()
  const disponiveis = async () =>
    (await ana.get(`/api/semanas/${passada}`)).body.metas.map(
      (meta: { blocos: { disponivel: boolean }[] }) => meta.blocos[0]!.disponivel,
    )
  expect(await disponiveis()).toEqual([true, true])

  const perdido = { data: '2026-12-17', inicioMinuto: 500, fimMinuto: 520 }
  const { body } = await ana.post('/api/indisponibilidades').send(perdido).expect(201)
  expect(await disponiveis()).toEqual([true, false])
  expect((await ana.get('/api/indisponibilidades')).body).toEqual([body])

  const bia = await entrarComo('bia')
  expect((await bia.delete(`/api/indisponibilidades/${body.id}`)).status).toBe(404)
  expect((await ana.delete(`/api/indisponibilidades/${body.id}`)).status).toBe(204)
  expect((await ana.post('/api/indisponibilidades').send({ ...perdido, data: '2026-12-15' })).status).toBe(400)
})
