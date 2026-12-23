import { chamarApi } from './cliente'

export type Respostas = {
  objetivo: string
  percentualPratica: number
  prazoData: string | null
  prazoDescricao: string | null
}
export type Perfil = Respostas & { configurado: boolean }

// null = ainda não respondeu às perguntas iniciais.
export function buscarPerfil() {
  return chamarApi<Perfil | null>('GET', '/perfil')
}

export function salvarPerfil(respostas: Respostas) {
  return chamarApi<Perfil>('PUT', '/perfil', respostas)
}

export function concluirConfiguracao() {
  return chamarApi<Perfil>('POST', '/configuracao/concluir')
}
