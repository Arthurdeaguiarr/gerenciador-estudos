import { chamarApi } from './cliente'

// diaSemana: 1 = domingo ... 7 = sábado. Minutos desde a meia-noite: 19h30 = 1170.
export type Horario = { diaSemana: number; inicioMinuto: number; fimMinuto: number }

export function buscarDisponibilidade() {
  return chamarApi<Horario[]>('GET', '/disponibilidade')
}

export function salvarDisponibilidade(horarios: Horario[]) {
  return chamarApi<Horario[]>('PUT', '/disponibilidade', horarios)
}
