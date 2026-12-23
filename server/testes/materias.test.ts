import { afterAll, beforeEach, expect, test } from 'vitest'
import { prisma } from '../src/banco.js'
import { entrarComo, limparBanco } from './ajudantes.js'

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

test('cria, lista, renomeia, arquiva e desarquiva uma matéria', async () => {
  const ana = await entrarComo('ana')
  const criada = await ana.post('/api/materias').send({ nome: ' Cálculo ' })
  expect(criada.status).toBe(201)
  expect(criada.body).toMatchObject({ nome: 'Cálculo', arquivadaEm: null, atividades: [] })

  const url = `/api/materias/${criada.body.id}`
  expect((await ana.patch(url).send({ nome: 'Cálculo I' })).body.nome).toBe('Cálculo I')

  // Só o que foi enviado muda.
  const arquivada = await ana.patch(url).send({ arquivada: true })
  expect(arquivada.body).toMatchObject({ nome: 'Cálculo I', arquivadaEm: expect.any(String) })
  expect((await ana.patch(url).send({ nome: 'Cálculo 1' })).body.arquivadaEm).not.toBeNull()
  expect((await ana.patch(url).send({ arquivada: false })).body.arquivadaEm).toBeNull()

  expect((await ana.get('/api/materias')).body).toHaveLength(1)
})

test('nome repetido responde 409 e diz se a existente está arquivada', async () => {
  const ana = await entrarComo('ana')
  const { body } = await ana.post('/api/materias').send({ nome: 'Lógica' })

  const ativa = await ana.post('/api/materias').send({ nome: 'lógica' })
  expect(ativa.status).toBe(409)
  expect(ativa.body.erro.codigo).toBe('NOME_EM_USO')

  await ana.patch(`/api/materias/${body.id}`).send({ arquivada: true })
  const arquivada = await ana.post('/api/materias').send({ nome: 'Lógica' })
  expect(arquivada.status).toBe(409)
  expect(arquivada.body.erro.codigo).toBe('MATERIA_ARQUIVADA')
})

test('cria, altera e exclui atividades', async () => {
  const ana = await entrarComo('ana')
  const materia = await ana.post('/api/materias').send({ nome: 'React' })
  const url = `/api/materias/${materia.body.id}/atividades`

  const criada = await ana.post(url).send({ nome: 'Aulas', tipo: 'TEORIA' })
  expect(criada.status).toBe(201)
  expect((await ana.post(url).send({ nome: 'Aulas', tipo: 'PRATICA' })).status).toBe(409)
  expect((await ana.post(url).send({ nome: 'Projeto', tipo: 'OUTRO' })).status).toBe(400)

  const alterada = await ana.patch(`/api/atividades/${criada.body.id}`).send({ tipo: 'PRATICA' })
  expect(alterada.body).toMatchObject({ nome: 'Aulas', tipo: 'PRATICA' })

  expect((await ana.delete(`/api/atividades/${criada.body.id}`)).status).toBe(204)
  expect((await ana.delete(`/api/atividades/${criada.body.id}`)).status).toBe(404)
})

test('atividade com sessões não pode ser excluída nem mudar de tipo', async () => {
  const ana = await entrarComo('ana')
  const materia = await ana.post('/api/materias').send({ nome: 'React' })
  const { body: atividade } = await ana
    .post(`/api/materias/${materia.body.id}/atividades`)
    .send({ nome: 'Aulas', tipo: 'TEORIA' })
  await prisma.sessaoEstudo.create({ data: { atividadeId: atividade.id, inicio: new Date() } })

  const resposta = await ana.delete(`/api/atividades/${atividade.id}`)
  expect(resposta.status).toBe(409)
  expect(resposta.body.erro.codigo).toBe('ATIVIDADE_COM_SESSOES')

  // Também não muda de tipo, mas pode ser renomeada.
  const url = `/api/atividades/${atividade.id}`
  expect((await ana.patch(url).send({ tipo: 'PRATICA' })).status).toBe(409)
  expect((await ana.patch(url).send({ nome: 'Curso', tipo: 'TEORIA' })).status).toBe(200)
})

test('ninguém vê nem altera as matérias de outra pessoa', async () => {
  const ana = await entrarComo('ana')
  const bia = await entrarComo('bia')
  const { body: materia } = await ana.post('/api/materias').send({ nome: 'React' })
  const url = `/api/materias/${materia.id}`
  const atividade = { nome: 'Aulas', tipo: 'TEORIA' }
  const { body: criada } = await ana.post(`${url}/atividades`).send(atividade)

  expect((await bia.get('/api/materias')).body).toEqual([])
  expect((await bia.patch(url).send({ nome: 'Invadida' })).status).toBe(404)
  expect((await bia.post(`${url}/atividades`).send({ ...atividade, nome: 'X' })).status).toBe(404)
  expect((await bia.patch(`/api/atividades/${criada.id}`).send({ nome: 'X' })).status).toBe(404)
  expect((await bia.delete(`/api/atividades/${criada.id}`)).status).toBe(404)

  // As duas podem ter uma matéria com o mesmo nome.
  expect((await bia.post('/api/materias').send({ nome: 'React' })).status).toBe(201)
  expect((await ana.get('/api/materias')).body[0]).toMatchObject({
    nome: 'React',
    atividades: [atividade],
  })
})

test('identificador inválido responde 400', async () => {
  const ana = await entrarComo('ana')
  expect((await ana.patch('/api/materias/abc').send({ nome: 'X' })).status).toBe(400)
  expect((await ana.patch('/api/materias/99999999999').send({ nome: 'X' })).status).toBe(400)
})
