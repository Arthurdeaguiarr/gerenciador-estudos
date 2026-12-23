import { chamarApi } from './cliente'
import type { TipoAtividade } from './materias'

export type Sessao = {
  id: number
  inicio: string // instante em UTC
  fim: string | null // null = cronômetro rodando
  minutos: number | null
  atividadeId: number
  atividade: string
  tipo: TipoAtividade
  materia: string
}
export type DadosSessao = { atividadeId: number; inicio: string; fim: string }

export function listarSessoes(semana: string) {
  return chamarApi<{ sessoes: Sessao[]; emAndamento: Sessao | null }>('GET', `/sessoes?semana=${semana}`)
}

export function registrarSessao(dados: DadosSessao) {
  return chamarApi<Sessao>('POST', '/sessoes', dados)
}

export function atualizarSessao(id: number, dados: Partial<DadosSessao>) {
  return chamarApi<Sessao>('PATCH', `/sessoes/${id}`, dados)
}

export function excluirSessao(id: number) {
  return chamarApi<void>('DELETE', `/sessoes/${id}`)
}

export function iniciarCronometro(atividadeId: number) {
  return chamarApi<Sessao>('POST', '/sessoes/cronometro', { atividadeId })
}

export function encerrarSessao(id: number) {
  return chamarApi<Sessao>('POST', `/sessoes/${id}/encerrar`)
}
