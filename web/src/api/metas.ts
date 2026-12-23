import { chamarApi } from './cliente'
import type { TipoAtividade } from './materias'

export type DadosBloco = {
  data: string // "2026-12-23"
  inicioMinuto: number
  fimMinuto: number
  tipo: TipoAtividade
}
export type Bloco = DadosBloco & { id: number; futuro: boolean }
export type Minutos = { minutosTeoria: number; minutosPratica: number }
export type Meta = Minutos & { id: number; materiaId: number; materia: string; blocos: Bloco[] }
export type Semana = { inicio: string; metas: Meta[] }

export function buscarSemana(inicio: string) {
  return chamarApi<Semana>('GET', `/semanas/${inicio}`)
}

export function criarMeta(dados: Minutos & { materiaId: number; semanaInicio: string }) {
  return chamarApi<Meta>('POST', '/metas', dados)
}

export function atualizarMeta(id: number, minutos: Minutos) {
  return chamarApi<Meta>('PATCH', `/metas/${id}`, minutos)
}

export function excluirMeta(id: number) {
  return chamarApi<void>('DELETE', `/metas/${id}`)
}

export function salvarBlocos(metaId: number, blocos: DadosBloco[]) {
  return chamarApi<Meta>('PUT', `/metas/${metaId}/blocos`, blocos)
}
