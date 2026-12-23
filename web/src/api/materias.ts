import { chamarApi } from './cliente'

export type TipoAtividade = 'TEORIA' | 'PRATICA'
export type DadosAtividade = { nome: string; tipo: TipoAtividade }
export type Atividade = DadosAtividade & { id: number }
export type Materia = {
  id: number
  nome: string
  arquivadaEm: string | null
  atividades: Atividade[]
}

export function listarMaterias() {
  return chamarApi<Materia[]>('GET', '/materias')
}

export function criarMateria(nome: string) {
  return chamarApi<Materia>('POST', '/materias', { nome })
}

export function atualizarMateria(id: number, dados: { nome?: string; arquivada?: boolean }) {
  return chamarApi<Materia>('PATCH', `/materias/${id}`, dados)
}

export function criarAtividade(materiaId: number, dados: DadosAtividade) {
  return chamarApi<Atividade>('POST', `/materias/${materiaId}/atividades`, dados)
}

export function atualizarAtividade(id: number, dados: DadosAtividade) {
  return chamarApi<Atividade>('PATCH', `/atividades/${id}`, dados)
}

export function excluirAtividade(id: number) {
  return chamarApi<void>('DELETE', `/atividades/${id}`)
}
