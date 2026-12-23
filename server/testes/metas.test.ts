import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { prisma } from '../src/banco.js'
import { textoParaData } from '../src/dominio/datas.js'
import { entrarComo, limparBanco } from './ajudantes.js'

// O relógio fica parado na quarta, 23/12/2026, 12h em Brasília. Só o Date é simulado.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T15:00:00Z') })
  await limparBanco()
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => prisma.$disconnect())

const semana = '2026-12-20'
const quinta = '2026-12-24'

async function prepararPlano() {
  const ana = await entrarComo('ana')
  const { body: react } = await ana.post('/api/materias').send({ nome: 'React' })
  const { body: logica } = await ana.post('/api/materias').send({ nome: 'Lógica' })
  // Quarta e quinta, das 8h às 14h.
  await ana.put('/api/disponibilidade').send([
    { diaSemana: 4, inicioMinuto: 480, fimMinuto: 840 },
    { diaSemana: 5, inicioMinuto: 480, fimMinuto: 840 },
  ])
  const criarMeta = (materiaId: number) =>
    ana.post('/api/metas').send({ materiaId, semanaInicio: semana, minutosTeoria: 60, minutosPratica: 120 })
  return { ana, react, logica, criarMeta }
}

const bloco = (inicioMinuto: number, fimMinuto: number, data = quinta) => ({
  data,
  inicioMinuto,
  fimMinuto,
  tipo: 'PRATICA',
})

test('cria, altera, lista e exclui metas', async () => {
  const { ana, react, criarMeta } = await prepararPlano()
  const { status, body: meta } = await criarMeta(react.id)
  expect(status).toBe(201)
  expect(meta).toMatchObject({ materia: 'React', minutosTeoria: 60, minutosPratica: 120, blocos: [] })
  expect((await criarMeta(react.id)).body.erro.codigo).toBe('META_REPETIDA')

  const url = `/api/metas/${meta.id}`
  expect((await ana.patch(url).send({ minutosTeoria: 0 })).body).toMatchObject({
    minutosTeoria: 0,
    minutosPratica: 120,
  })
  expect((await ana.patch(url).send({ minutosPratica: 0 })).status).toBe(400)

  expect((await ana.get(`/api/semanas/${semana}`)).body.metas).toHaveLength(1)
  expect((await ana.get('/api/semanas/2026-12-27')).body.metas).toEqual([])
  expect((await ana.get('/api/semanas/2026-12-21')).status).toBe(400) // segunda-feira

  expect((await ana.delete(url)).status).toBe(204)
  expect((await ana.delete(url)).status).toBe(404)
})

test('matéria arquivada não recebe meta', async () => {
  const { ana, react, criarMeta } = await prepararPlano()
  await ana.patch(`/api/materias/${react.id}`).send({ arquivada: true })
  expect((await criarMeta(react.id)).body.erro.codigo).toBe('MATERIA_ARQUIVADA')
})

test('distribui a meta e troca só os blocos futuros', async () => {
  const { ana, react, criarMeta } = await prepararPlano()
  const { body: meta } = await criarMeta(react.id)
  const url = `/api/metas/${meta.id}/blocos`
  // Um bloco de hoje cedo, que já passou.
  await prisma.blocoPlanejado.create({
    data: {
      metaId: meta.id,
      data: textoParaData('2026-12-23'),
      inicioMinuto: 480,
      fimMinuto: 540,
      tipo: 'TEORIA',
    },
  })

  await ana.put(url).send([bloco(480, 600)]).expect(200)
  // 720 = meio-dia de hoje: começar exatamente agora ainda vale.
  const { body } = await ana.put(url).send([bloco(720, 780, '2026-12-23'), bloco(600, 660)])
  expect(body.blocos).toMatchObject([
    { data: '2026-12-23', inicioMinuto: 480, futuro: false },
    { data: '2026-12-23', inicioMinuto: 720, futuro: true },
    { data: quinta, inicioMinuto: 600, futuro: true },
  ])
})

test.each([
  ['no passado', [bloco(660, 720, '2026-12-23')], 'O horário de 23/12 às 11:00 já passou.'],
  ['em outra semana', [bloco(480, 540, '2026-12-31')], 'O horário de 31/12 às 08:00 está fora da semana da meta.'],
  ['fora da disponibilidade', [bloco(800, 860)], 'O horário de 24/12 às 13:20 está fora dos seus horários livres.'],
  ['sobreposto no mesmo envio', [bloco(480, 600), bloco(540, 660)], 'O horário de 24/12 às 08:00 se sobrepõe a outro.'],
])('recusa bloco %s e mantém o plano', async (_caso, blocos, mensagem) => {
  const { ana, react, criarMeta } = await prepararPlano()
  const { body: meta } = await criarMeta(react.id)
  const url = `/api/metas/${meta.id}/blocos`
  await ana.put(url).send([bloco(480, 540)]).expect(200)

  const resposta = await ana.put(url).send(blocos)
  expect(resposta.status).toBe(400)
  expect(resposta.body.erro.mensagem).toBe(mensagem)

  const { body } = await ana.get(`/api/semanas/${semana}`)
  expect(body.metas[0].blocos).toHaveLength(1)
})

test('recusa sobreposição com outra meta e horário perdido', async () => {
  const { ana, react, logica, criarMeta } = await prepararPlano()
  const { body: metaReact } = await criarMeta(react.id)
  const { body: metaLogica } = await criarMeta(logica.id)
  await ana.put(`/api/metas/${metaReact.id}/blocos`).send([bloco(480, 600)]).expect(200)

  const url = `/api/metas/${metaLogica.id}/blocos`
  expect((await ana.put(url).send([bloco(540, 660)])).status).toBe(400)
  await ana.put(url).send([bloco(600, 660)]).expect(200)

  const { id: usuarioId } = (await ana.get('/api/usuario')).body
  await prisma.indisponibilidade.create({
    data: { usuarioId, data: textoParaData(quinta), inicioMinuto: 700, fimMinuto: 760 },
  })
  expect((await ana.put(url).send([bloco(690, 720)])).status).toBe(400)
})

test('ninguém vê nem altera as metas de outra pessoa', async () => {
  const { react, criarMeta } = await prepararPlano()
  const { body: meta } = await criarMeta(react.id)
  const bia = await entrarComo('bia')

  expect((await bia.get(`/api/semanas/${semana}`)).body.metas).toEqual([])
  expect((await bia.patch(`/api/metas/${meta.id}`).send({ minutosTeoria: 1 })).status).toBe(404)
  expect((await bia.put(`/api/metas/${meta.id}/blocos`).send([])).status).toBe(404)
  expect((await bia.delete(`/api/metas/${meta.id}`)).status).toBe(404)
  const criacao = { materiaId: react.id, semanaInicio: '2026-12-27', minutosTeoria: 60, minutosPratica: 0 }
  expect((await bia.post('/api/metas').send(criacao)).status).toBe(404)
})
