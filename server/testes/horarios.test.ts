import { expect, test } from 'vitest'
import { temSobreposicao } from '../src/dominio/horarios.js'

const intervalo = (inicioMinuto: number, fimMinuto: number) => ({ inicioMinuto, fimMinuto })

test.each([
  ['lista vazia', [], false],
  ['separados', [intervalo(480, 540), intervalo(600, 660)], false],
  ['encostados', [intervalo(480, 540), intervalo(540, 600)], false],
  ['cruzados e fora de ordem', [intervalo(530, 600), intervalo(480, 540)], true],
  ['um dentro do outro', [intervalo(480, 720), intervalo(500, 510)], true],
  ['iguais', [intervalo(480, 540), intervalo(480, 540)], true],
])('temSobreposicao: %s', (_caso, intervalos, esperado) => {
  expect(temSobreposicao(intervalos)).toBe(esperado)
})
