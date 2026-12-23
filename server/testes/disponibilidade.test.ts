import { afterAll, beforeEach, expect, test } from 'vitest'
import { prisma } from '../src/banco.js'
import { entrarComo, limparBanco } from './ajudantes.js'

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

const url = '/api/disponibilidade'
const segunda = { diaSemana: 2, inicioMinuto: 1170, fimMinuto: 1290 }
const domingo = { diaSemana: 1, inicioMinuto: 1380, fimMinuto: 1440 }

test('substitui a grade inteira, sem tocar na de outra pessoa', async () => {
  const ana = await entrarComo('ana')
  const bia = await entrarComo('bia')
  expect((await ana.get(url)).body).toEqual([])

  await bia.put(url).send([segunda])
  expect((await ana.put(url).send([segunda, domingo])).body).toEqual([domingo, segunda])
  expect((await ana.put(url).send([domingo])).body).toEqual([domingo])
  expect((await ana.put(url).send([])).body).toEqual([])
  expect((await bia.get(url)).body).toEqual([segunda])
})

test.each([
  ['sobreposição', [segunda, { ...segunda, inicioMinuto: 1200 }], 'Há horários sobrepostos em: segunda.'],
  ['fim antes do início', [{ ...segunda, fimMinuto: 60 }], 'O fim precisa ser depois do início.'],
  ['dia inexistente', [{ ...segunda, diaSemana: 8 }], undefined],
])('%s responde 400 e mantém a grade atual', async (_caso, horarios, mensagem) => {
  const ana = await entrarComo('ana')
  await ana.put(url).send([domingo])

  const resposta = await ana.put(url).send(horarios)
  expect(resposta.status).toBe(400)
  if (mensagem) expect(resposta.body.erro.mensagem).toBe(mensagem)
  expect((await ana.get(url)).body).toEqual([domingo])
})
