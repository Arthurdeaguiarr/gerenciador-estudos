import { expect, test } from 'vitest'
import { diaDaSemana, emBrasilia, somarDias } from '../src/dominio/datas.js'
import { cabeEm, horariosLivres } from '../src/dominio/horarios.js'

test('emBrasilia usa o dia de Brasília, não o de UTC', () => {
  // 01h30 de quinta em UTC ainda é 22h30 de quarta em Brasília.
  expect(emBrasilia(new Date('2026-12-24T01:30:00Z'))).toEqual({ data: '2026-12-23', minuto: 1350 })
  expect(emBrasilia(new Date('2026-12-24T03:00:00Z'))).toEqual({ data: '2026-12-24', minuto: 0 })
})

test('dia da semana e soma de dias', () => {
  expect(diaDaSemana('2026-12-20')).toBe(1)
  expect(diaDaSemana('2026-12-26')).toBe(7)
  expect(somarDias('2026-12-27', 6)).toBe('2027-01-02')
})

test('horariosLivres junta os encostados e desconta os ocupados', () => {
  const manha = [
    { inicioMinuto: 540, fimMinuto: 600 },
    { inicioMinuto: 480, fimMinuto: 540 },
  ]
  expect(horariosLivres(manha, [])).toEqual([{ inicioMinuto: 480, fimMinuto: 600 }])
  expect(horariosLivres(manha, [{ inicioMinuto: 500, fimMinuto: 560 }])).toEqual([
    { inicioMinuto: 480, fimMinuto: 500 },
    { inicioMinuto: 560, fimMinuto: 600 },
  ])
  expect(horariosLivres(manha, [{ inicioMinuto: 0, fimMinuto: 1440 }])).toEqual([])
  // Um ocupado que não toca no livre não muda nada.
  expect(horariosLivres(manha, [{ inicioMinuto: 700, fimMinuto: 800 }])).toEqual([
    { inicioMinuto: 480, fimMinuto: 600 },
  ])
  expect(cabeEm({ inicioMinuto: 480, fimMinuto: 600 }, horariosLivres(manha, []))).toBe(true)
  expect(cabeEm({ inicioMinuto: 480, fimMinuto: 601 }, horariosLivres(manha, []))).toBe(false)
})
