import { chamarApi } from './cliente'

// diaSemana: 1 = domingo ... 7 = sábado. Minutos desde a meia-noite: 19h30 = 1170.
export type Horario = { diaSemana: number; inicioMinuto: number; fimMinuto: number }

export function buscarDisponibilidade() {
  return chamarApi<Horario[]>('GET', '/disponibilidade')
}

export function salvarDisponibilidade(horarios: Horario[]) {
  return chamarApi<Horario[]>('PUT', '/disponibilidade', horarios)
}

// Um horário perdido em um dia específico, por causa de um imprevisto.
export type DadosImprevisto = { data: string; inicioMinuto: number; fimMinuto: number }
export type Imprevisto = DadosImprevisto & { id: number }

export function listarImprevistos() {
  return chamarApi<Imprevisto[]>('GET', '/indisponibilidades')
}

export function criarImprevisto(dados: DadosImprevisto) {
  return chamarApi<Imprevisto>('POST', '/indisponibilidades', dados)
}

export function excluirImprevisto(id: number) {
  return chamarApi<void>('DELETE', `/indisponibilidades/${id}`)
}
