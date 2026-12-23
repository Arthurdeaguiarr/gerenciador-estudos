import { expect, test } from 'vitest'
import { alcancou, quantoFalta, semanasSeguidas, somarPorMateria } from '../src/dominio/progresso.js'

const sessao = (inicio: string, fim: string, tipo: 'TEORIA' | 'PRATICA', materiaId = 1) => ({
  inicio: new Date(inicio),
  fim: new Date(fim),
  tipo,
  materiaId,
})

test('soma os minutos por matéria e tipo', () => {
  const totais = somarPorMateria([
    sessao('2026-12-21T10:00:00Z', '2026-12-21T11:00:00Z', 'TEORIA'),
    sessao('2026-12-22T10:00:00Z', '2026-12-22T10:30:59Z', 'TEORIA'),
    sessao('2026-12-22T12:00:00Z', '2026-12-22T12:45:00Z', 'PRATICA'),
    sessao('2026-12-22T14:00:00Z', '2026-12-22T14:10:00Z', 'PRATICA', 2),
  ])
  expect(totais.get(1)).toEqual({ teoria: 90, pratica: 45 })
  expect(totais.get(2)).toEqual({ teoria: 0, pratica: 10 })
})

test('a meta é alcançada pelo total, e o que falta nunca é negativo', () => {
  const meta = { minutosTeoria: 60, minutosPratica: 60 }
  expect(alcancou(meta, { teoria: 119, pratica: 0 })).toBe(false)
  expect(alcancou(meta, { teoria: 120, pratica: 0 })).toBe(true)
  expect(quantoFalta(meta, { teoria: 90, pratica: 20 })).toEqual({ teoria: 0, pratica: 40 })
})

test('semanas seguidas de estudo', () => {
  const em = (...dias: string[]) => dias.map((dia) => ({ inicio: new Date(`${dia}T15:00:00Z`) }))
  const hoje = '2026-12-23'
  expect(semanasSeguidas([], hoje)).toBe(0)
  expect(semanasSeguidas(em('2026-12-21', '2026-12-15', '2026-12-08'), hoje)).toBe(3)
  // A semana atual ainda vazia não quebra a sequência; uma falha no meio quebra.
  expect(semanasSeguidas(em('2026-12-15', '2026-12-01'), hoje)).toBe(1)
})
