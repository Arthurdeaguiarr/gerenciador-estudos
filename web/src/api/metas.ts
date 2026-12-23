import { chamarApi } from './cliente'
import type { TipoAtividade } from './materias'

export type DadosBloco = {
  data: string // "2026-12-23"
  inicioMinuto: number
  fimMinuto: number
  tipo: TipoAtividade
}
// disponivel = false: um imprevisto ou uma mudança na grade tirou este horário.
export type Bloco = DadosBloco & { id: number; futuro: boolean; disponivel: boolean }
export type Minutos = { minutosTeoria: number; minutosPratica: number }
type Realizado = { realizadoTeoria: number; realizadoPratica: number }
export type Meta = Minutos &
  Realizado & { id: number; materiaId: number; materia: string; alcancada: boolean; blocos: Bloco[] }
export type Semana = {
  inicio: string
  metas: Meta[]
  semMeta: (Realizado & { materiaId: number; materia: string })[]
}
export type SemanaPassada = {
  inicio: string
  minutosPlanejados: number
  minutosRealizados: number
  diasEstudados: number
  metas: number
  alcancadas: number
}

export function buscarSemana(inicio: string) {
  return chamarApi<Semana>('GET', `/semanas/${inicio}`)
}

// Na primeira abertura da semana, copia o plano da anterior.
export function prepararSemana(inicio: string) {
  return chamarApi<Semana>('POST', `/semanas/${inicio}/preparar`)
}

export function buscarHistorico() {
  return chamarApi<{ semanasSeguidas: number; semanas: SemanaPassada[] }>('GET', '/semanas')
}

export function criarMeta(dados: Minutos & { materiaId: number; semanaInicio: string }) {
  return chamarApi<void>('POST', '/metas', dados)
}

export function atualizarMeta(id: number, minutos: Minutos) {
  return chamarApi<void>('PATCH', `/metas/${id}`, minutos)
}

export function excluirMeta(id: number) {
  return chamarApi<void>('DELETE', `/metas/${id}`)
}

export function salvarBlocos(metaId: number, blocos: DadosBloco[]) {
  return chamarApi<void>('PUT', `/metas/${metaId}/blocos`, blocos)
}
