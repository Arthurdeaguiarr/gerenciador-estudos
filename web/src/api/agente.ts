import { chamarApi } from './cliente'
import type { DadosBloco, Minutos } from './metas'

export type Mensagem = { autor: 'usuario' | 'assistente'; texto: string }
export type Proposta = {
  id: number
  semanaInicio: string
  resumo: string
  metas: (Minutos & { materiaId: number; materia: string; blocos: DadosBloco[] })[]
}

export function conversar(mensagens: Mensagem[]) {
  return chamarApi<{ texto: string; proposta: Proposta | null }>('POST', '/agente/mensagens', {
    mensagens,
  })
}

export function buscarProposta() {
  return chamarApi<Proposta | null>('GET', '/propostas/pendente')
}

export function confirmarProposta(id: number) {
  return chamarApi<void>('POST', `/propostas/${id}/confirmar`)
}

export function recusarProposta(id: number) {
  return chamarApi<void>('POST', `/propostas/${id}/recusar`)
}
