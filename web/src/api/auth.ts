import { chamarApi } from './cliente'

export type Usuario = { id: number; nome: string; email: string }

export function cadastrar(dados: { nome: string; email: string; senha: string }) {
  return chamarApi<Usuario>('POST', '/auth/cadastro', dados)
}

export function entrar(dados: { email: string; senha: string }) {
  return chamarApi<Usuario>('POST', '/auth/login', dados)
}

export function sair() {
  return chamarApi<void>('POST', '/auth/logout')
}

export function buscarUsuario() {
  return chamarApi<Usuario>('GET', '/usuario')
}
