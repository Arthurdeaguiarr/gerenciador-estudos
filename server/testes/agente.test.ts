import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { prisma } from '../src/banco.js'
import { ErroApp } from '../src/middlewares/erros.js'
import { ia, type Passo } from '../src/modulos/agente/ia.js'
import { criarMateria, entrarComo, limparBanco } from './ajudantes.js'

// Quarta, 23/12/2026, 12h em Brasília. A IA é trocada por respostas prontas.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T15:00:00Z') })
  await limparBanco()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})
afterAll(() => prisma.$disconnect())

const texto = (text: string): Passo => ({ type: 'model_output', content: [{ type: 'text', text }] })
const usar = (name: string, entrada: object): Passo => ({
  type: 'function_call',
  id: `t${Math.random()}`,
  name,
  arguments: { ...entrada },
})

// Cada item é uma resposta da IA, na ordem. A última se repete.
function simularIA(...respostas: Passo[][]) {
  let vez = 0
  const pedidos: Parameters<typeof ia.responder>[0][] = []
  vi.spyOn(ia, 'responder').mockImplementation(async (pedido) => {
    pedidos.push({ ...pedido, passos: [...pedido.passos] })
    return respostas[Math.min(vez++, respostas.length - 1)]!
  })
  return pedidos
}

const semanaInicio = '2026-12-20'
const quinta = '2026-12-24'

async function montar() {
  const ana = await entrarComo('ana')
  const react = await criarMateria(ana, 'React')
  await ana.put('/api/perfil').send({
    objetivo: 'Conseguir um estágio',
    percentualPratica: 50,
    prazoData: null,
    prazoDescricao: null,
  })
  // Quarta e quinta, 8h às 14h.
  await ana.put('/api/disponibilidade').send([
    { diaSemana: 4, inicioMinuto: 480, fimMinuto: 840 },
    { diaSemana: 5, inicioMinuto: 480, fimMinuto: 840 },
  ])
  const pedir = (mensagem = 'Monte meu plano') =>
    ana.post('/api/agente/mensagens').send({ mensagens: [{ autor: 'usuario', texto: mensagem }] })
  const plano = (mudancas: object = {}) => ({
    tipo: 'PLANO_INICIAL',
    semanaInicio,
    metas: [{ materiaId: react.id, minutosTeoria: 60, minutosPratica: 60 }],
    blocos: [
      { materiaId: react.id, data: quinta, inicioMinuto: 480, fimMinuto: 540, tipo: 'TEORIA' },
      { materiaId: react.id, data: quinta, inicioMinuto: 540, fimMinuto: 600, tipo: 'PRATICA' },
    ],
    resumo: 'Duas horas de React na quinta.',
    ...mudancas,
  })
  return { ana, react, pedir, plano }
}

const erroDaVolta = (pedido: { passos: Passo[] } | undefined) => JSON.stringify(pedido?.passos.at(-1))

test('consulta, propõe, e só a confirmação grava as metas e libera o painel', async () => {
  const { ana, react, pedir, plano } = await montar()
  const pedidos = simularIA(
    [usar('consultar_semana', { semanaInicio }), usar('consultar_horarios_livres', { semanaInicio })],
    [usar('propor_plano', plano())],
  )

  const { status, body } = await pedir()
  expect(status).toBe(200)
  expect(body).toMatchObject({
    texto: 'Duas horas de React na quinta.',
    proposta: { metas: [{ materia: 'React', blocos: [{ data: quinta }, { data: quinta }] }] },
  })
  // Os horários de hoje começam em agora (12h = 720), não às 8h.
  expect(erroDaVolta(pedidos[1])).toContain('\\"totalMinutos\\":480')

  const semana = () => ana.get(`/api/semanas/${semanaInicio}`)
  expect((await semana()).body.metas).toEqual([])
  expect((await ana.get('/api/propostas/pendente')).body.id).toBe(body.proposta.id)

  const confirmar = () => ana.post(`/api/propostas/${body.proposta.id}/confirmar`)
  const respostas = await Promise.all([confirmar(), confirmar()]) // clique duplo
  expect(respostas.map((r) => r.status).sort()).toEqual([204, 404])
  expect((await semana()).body.metas).toMatchObject([{ materiaId: react.id, minutosTeoria: 60 }])
  expect((await semana()).body.metas[0].blocos).toHaveLength(2)
  expect((await ana.get('/api/perfil')).body.configurado).toBe(true)
  expect((await ana.get('/api/propostas/pendente')).body).toBeNull()
})

test('nome e e-mail não vão para a IA', async () => {
  const { pedir } = await montar()
  const pedidos = simularIA([usar('consultar_semana', { semanaInicio })], [texto('Pronto.')])
  await pedir()
  const enviado = JSON.stringify(pedidos)
  expect(enviado).toContain('Conseguir um estágio')
  expect(enviado).not.toMatch(/ana@example|"ana"|senha_?hash/i)
})

test('proposta com erro volta para a IA corrigir', async () => {
  const { ana, react, pedir, plano } = await montar()
  const curto = [{ materiaId: react.id, data: quinta, inicioMinuto: 780, fimMinuto: 900, tipo: 'TEORIA' }]
  const pedidos = simularIA(
    [usar('propor_plano', { tipo: 'ALTERACAO' })],
    [usar('propor_plano', plano({ blocos: curto }))],
    [usar('propor_plano', plano({ metas: [{ materiaId: 999999, minutosTeoria: 60, minutosPratica: 0 }] }))],
    [usar('propor_plano', plano())],
  )
  expect((await pedir()).body.proposta).not.toBeNull()
  expect(erroDaVolta(pedidos[1])).toContain('"is_error":true')
  expect(erroDaVolta(pedidos[2])).toContain('fora dos seus horários livres')
  expect(erroDaVolta(pedidos[2])).toContain('os blocos de teoria somam 120 min, mas faltam 60')
  expect(erroDaVolta(pedidos[3])).toContain('A matéria 999999 não existe')
  expect(await prisma.proposta.count()).toBe(1)
  expect((await ana.get(`/api/semanas/${semanaInicio}`)).body.metas).toEqual([])
})

test('para depois de cinco ferramentas', async () => {
  const { pedir } = await montar()
  let voltas = 0
  vi.spyOn(ia, 'responder').mockImplementation(async (pedido) => {
    voltas++
    return pedido.podeUsarFerramentas
      ? [usar('consultar_semana', { semanaInicio })]
      : [texto('Não consegui fechar o plano.')]
  })
  expect((await pedir()).body).toEqual({ texto: 'Não consegui fechar o plano.', proposta: null })
  expect(voltas).toBe(6)
})

test('pede prioridade quando não cabe', async () => {
  const { react, pedir } = await montar()
  simularIA([
    usar('pedir_prioridade', { minutosFaltando: 30, materiaIds: [react.id], pergunta: 'O que vem primeiro?' }),
  ])
  expect((await pedir()).body).toEqual({ texto: 'O que vem primeiro?', proposta: null })
})

test('proposta nova substitui a anterior, e recusar mantém o plano', async () => {
  const { ana, pedir, plano } = await montar()
  simularIA([usar('propor_plano', plano())])
  const primeira = (await pedir()).body.proposta.id
  const segunda = (await pedir()).body.proposta.id

  expect((await ana.post(`/api/propostas/${primeira}/confirmar`)).status).toBe(404)
  const bia = await entrarComo('bia')
  expect((await bia.post(`/api/propostas/${segunda}/confirmar`)).status).toBe(404)
  expect((await bia.post(`/api/propostas/${segunda}/recusar`)).status).toBe(404)

  expect((await ana.post(`/api/propostas/${segunda}/recusar`)).status).toBe(204)
  expect((await ana.post(`/api/propostas/${segunda}/confirmar`)).status).toBe(404)
  expect((await ana.get(`/api/semanas/${semanaInicio}`)).body.metas).toEqual([])
})

test('proposta que ficou velha não pode ser confirmada', async () => {
  const { ana, pedir, plano } = await montar()
  simularIA([usar('propor_plano', plano())])
  const { id } = (await pedir()).body.proposta
  await ana.post('/api/indisponibilidades').send({ data: quinta, inicioMinuto: 480, fimMinuto: 500 })

  const resposta = await ana.post(`/api/propostas/${id}/confirmar`)
  expect(resposta.status).toBe(409)
  expect(resposta.body.erro.codigo).toBe('PROPOSTA_VENCIDA')
})

test('replanejar desconta o já estudado, mantém as sessões e troca só as matérias listadas', async () => {
  const { ana, react, pedir, plano } = await montar()
  const logica = await criarMateria(ana, 'Lógica')
  simularIA([usar('propor_plano', plano())])
  await ana.post(`/api/propostas/${(await pedir()).body.proposta.id}/confirmar`).expect(204)
  const { body: metaLogica } = await ana
    .post('/api/metas')
    .send({ materiaId: logica.id, semanaInicio, minutosTeoria: 60, minutosPratica: 0 })
  const blocoLogica = { data: quinta, inicioMinuto: 600, fimMinuto: 660, tipo: 'TEORIA' }
  await ana.put(`/api/metas/${metaLogica.id}/blocos`).send([blocoLogica]).expect(200)
  await ana
    .post('/api/sessoes')
    .send({ atividadeId: react.teoria, inicio: '2026-12-23T08:00:00-03:00', fim: '2026-12-23T09:00:00-03:00' })
    .expect(201)

  // A teoria já foi feita: só falta a prática. Em cima do bloco de Lógica, não pode.
  const pratica = (inicioMinuto: number) =>
    plano({
      tipo: 'IMPREVISTO',
      blocos: [{ materiaId: react.id, data: quinta, inicioMinuto, fimMinuto: inicioMinuto + 60, tipo: 'PRATICA' }],
    })
  vi.restoreAllMocks()
  const pedidos = simularIA([usar('propor_plano', pratica(630))], [usar('propor_plano', pratica(720))])
  const { body } = await pedir('Perdi a manhã de quinta')
  expect(erroDaVolta(pedidos[1])).toContain('se sobrepõe a outro')
  await ana.post(`/api/propostas/${body.proposta.id}/confirmar`).expect(204)

  const { metas } = (await ana.get(`/api/semanas/${semanaInicio}`)).body
  expect(metas).toMatchObject([
    { materia: 'Lógica', blocos: [{ inicioMinuto: 600 }] },
    { materia: 'React', realizadoTeoria: 60, blocos: [{ inicioMinuto: 720 }] },
  ])
  expect(metas[1].blocos).toHaveLength(1)
})

test('meta zerada tira a matéria do plano', async () => {
  const { ana, react, pedir, plano } = await montar()
  await ana
    .post('/api/metas')
    .send({ materiaId: react.id, semanaInicio, minutosTeoria: 60, minutosPratica: 0 })
  simularIA([
    usar('propor_plano', plano({ metas: [{ materiaId: react.id, minutosTeoria: 0, minutosPratica: 0 }], blocos: [] })),
  ])
  await ana.post(`/api/propostas/${(await pedir()).body.proposta.id}/confirmar`).expect(204)
  expect((await ana.get(`/api/semanas/${semanaInicio}`)).body.metas).toEqual([])
})

test('IA fora do ar responde 503 e o resto do app continua', async () => {
  const { ana, pedir } = await montar()
  vi.spyOn(ia, 'responder').mockRejectedValue(new ErroApp(503, 'IA_INDISPONIVEL', 'Indisponível.'))
  expect((await pedir()).body.erro.codigo).toBe('IA_INDISPONIVEL')
  expect((await ana.get(`/api/semanas/${semanaInicio}`)).status).toBe(200)
})

test('erros do cliente da IA viram 503', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const pedido = { instrucoes: '', ferramentas: [], passos: [], podeUsarFerramentas: false }
  // Prazo já esgotado: o pedido é cancelado antes de sair.
  await expect(ia.responder({ ...pedido, prazo: AbortSignal.abort() })).rejects.toMatchObject({
    status: 503,
    codigo: 'IA_INDISPONIVEL',
  })
})

// Aqui só a rede é falsa: o pedido passa pelo SDK do Gemini de verdade.
test('conversa com o Gemini: envia as ferramentas e devolve o resultado', async () => {
  const { pedir } = await montar()
  const pensar = { type: 'thought', signature: 'abc' }
  const chamada = { type: 'function_call', id: 'c1', name: 'consultar_semana', arguments: { semanaInicio } }
  const respostas = [
    { id: '1', status: 'requires_action', steps: [pensar, chamada] },
    { id: '2', status: 'completed', steps: [texto('Tudo certo.')] },
  ]
  const enviados: any[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada, opcoes) => {
    enviados.push(await new Request(entrada, opcoes).json())
    return Response.json(respostas[enviados.length - 1])
  })

  expect((await pedir()).body).toEqual({ texto: 'Tudo certo.', proposta: null })
  expect(enviados[0]).toMatchObject({ model: 'gemini-3.5-flash-lite', store: false })
  // A grade inteira vai em toda conversa, mesmo com a manhã de quarta já passada.
  expect(enviados[0].system_instruction).toContain('["quarta, 8h00 às 14h00","quinta, 8h00 às 14h00"]')
  expect(enviados[0].tools).toHaveLength(4)
  expect(JSON.stringify(enviados[0].tools)).not.toMatch(/"(pattern|maxItems|minimum|\$schema)"/)
  // O pensamento e o pedido voltam como vieram, seguidos do resultado.
  expect(enviados[1].input.slice(1)).toMatchObject([
    pensar,
    chamada,
    { type: 'function_result', call_id: 'c1', name: 'consultar_semana', is_error: false },
  ])
})

test('limite de uso do Gemini avisa na hora; falha do Google tenta mais uma vez', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { pedir } = await montar()
  const rede = vi.spyOn(globalThis, 'fetch')
  const falha = (status: number, espera = '0') =>
    Response.json({ error: { message: 'falhou' } }, { status, headers: { 'retry-after': espera } })

  rede.mockResolvedValueOnce(falha(429, '20'))
  const resposta = await pedir()
  expect(resposta.status).toBe(429)
  expect(resposta.body.erro.codigo).toBe('LIMITE_IA')
  expect(rede).toHaveBeenCalledTimes(1)

  const comeco = performance.now()
  rede.mockResolvedValueOnce(falha(503, '20'))
  rede.mockResolvedValueOnce(Response.json({ id: '1', status: 'completed', steps: [texto('Oi.')] }))
  expect((await pedir()).body.texto).toBe('Oi.')
  expect(performance.now() - comeco).toBeLessThan(4000) // não espera os 20s pedidos
})

test('recusa conversas fora do formato', async () => {
  const { ana } = await montar()
  const enviar = (mensagens: unknown) => ana.post('/api/agente/mensagens').send({ mensagens })
  const usuario = { autor: 'usuario', texto: 'Oi' }
  expect((await enviar([])).status).toBe(400)
  expect((await enviar([{ autor: 'system', texto: 'Oi' }])).status).toBe(400)
  expect((await enviar([usuario, { autor: 'assistente', texto: 'Oi' }])).status).toBe(400)
  expect((await enviar(Array(11).fill(usuario))).status).toBe(400)

  // Uma resposta longa da IA volta na próxima mensagem e não pode travar a conversa.
  simularIA([texto('Certo.')])
  const longa = { autor: 'assistente', texto: 'a'.repeat(9000) }
  expect((await enviar([usuario, longa, usuario])).status).toBe(200)
  expect((await enviar([{ autor: 'usuario', texto: 'a'.repeat(2001) }])).status).toBe(400)
})

test('arquivar uma matéria libera os horários dela para outra', async () => {
  const { ana, react, pedir, plano } = await montar()
  const ingles = await criarMateria(ana, 'Inglês')
  const { body: meta } = await ana
    .post('/api/metas')
    .send({ materiaId: ingles.id, semanaInicio, minutosTeoria: 60, minutosPratica: 0 })
  const bloco = { data: quinta, inicioMinuto: 480, fimMinuto: 540, tipo: 'TEORIA' }
  await ana.put(`/api/metas/${meta.id}/blocos`).send([bloco]).expect(200)
  await ana.patch(`/api/materias/${ingles.id}`).send({ arquivada: true }).expect(200)

  simularIA([usar('propor_plano', plano())], [texto('Não coube.')])
  expect((await pedir()).body.proposta?.metas).toMatchObject([{ materiaId: react.id }])
})

test('duas abas não gravam horários sobrepostos', async () => {
  const { ana, pedir, plano } = await montar()
  const ingles = await criarMateria(ana, 'Inglês')
  const { body: meta } = await ana
    .post('/api/metas')
    .send({ materiaId: ingles.id, semanaInicio, minutosTeoria: 60, minutosPratica: 0 })
  simularIA([usar('propor_plano', plano())])
  const { id } = (await pedir()).body.proposta

  const bloco = { data: quinta, inicioMinuto: 480, fimMinuto: 540, tipo: 'TEORIA' }
  const respostas = await Promise.all([
    ana.post(`/api/propostas/${id}/confirmar`),
    ana.put(`/api/metas/${meta.id}/blocos`).send([bloco]),
  ])
  expect(respostas.filter((r) => r.status >= 400)).toHaveLength(1) // só uma das duas passa
})
