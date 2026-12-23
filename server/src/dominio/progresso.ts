import { emBrasilia, inicioDaSemana, somarDias } from './datas.js'

export type Tipo = 'TEORIA' | 'PRATICA'
export type SessaoFeita = { inicio: Date; fim: Date; tipo: Tipo; materiaId: number }
export type Realizado = { teoria: number; pratica: number }
type Planejado = { minutosTeoria: number; minutosPratica: number }

const MINUTO = 60_000

export function duracaoEmMinutos(sessao: { inicio: Date; fim: Date }) {
  return Math.floor((sessao.fim.getTime() - sessao.inicio.getTime()) / MINUTO)
}

// Corta os segundos. As sessões são comparadas por minuto: parar o cronômetro às
// 10:05:30 não pode impedir o registro de outra sessão às 10:05.
export function minutoCheio(instante: Date) {
  return new Date(Math.floor(instante.getTime() / MINUTO) * MINUTO)
}

export function somarPorMateria(sessoes: SessaoFeita[]) {
  const totais = new Map<number, Realizado>()
  for (const sessao of sessoes) {
    const total = totais.get(sessao.materiaId) ?? { teoria: 0, pratica: 0 }
    if (sessao.tipo === 'TEORIA') total.teoria += duracaoEmMinutos(sessao)
    else total.pratica += duracaoEmMinutos(sessao)
    totais.set(sessao.materiaId, total)
  }
  return totais
}

// A meta é alcançada pelo total, somando teoria e prática.
export function alcancou(meta: Planejado, realizado: Realizado) {
  return realizado.teoria + realizado.pratica >= meta.minutosTeoria + meta.minutosPratica
}

export function quantoFalta(meta: Planejado, realizado: Realizado): Realizado {
  return {
    teoria: Math.max(0, meta.minutosTeoria - realizado.teoria),
    pratica: Math.max(0, meta.minutosPratica - realizado.pratica),
  }
}

// Quantas semanas seguidas, até hoje, tiveram algum estudo. Se a semana atual ainda
// não teve, a contagem começa na anterior: ainda dá tempo de estudar.
export function semanasSeguidas(sessoes: { inicio: Date }[], hoje: string) {
  const comEstudo = new Set(sessoes.map((s) => inicioDaSemana(emBrasilia(s.inicio).data)))
  let semana = inicioDaSemana(hoje)
  if (!comEstudo.has(semana)) semana = somarDias(semana, -7)

  let total = 0
  while (comEstudo.has(semana)) {
    total++
    semana = somarDias(semana, -7)
  }
  return total
}
