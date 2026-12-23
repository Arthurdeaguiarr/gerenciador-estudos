import { dataParaTexto, textoParaData } from '../../dominio/datas.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as repositorio from './perfil.repositorio.js'

export type DadosPerfil = {
  objetivo: string
  percentualPratica: number
  prazoData: string | null
  prazoDescricao: string | null
}

// Devolve null para quem ainda não respondeu às perguntas iniciais.
export async function buscar(usuarioId: number) {
  const perfil = await repositorio.buscar(usuarioId)
  if (!perfil) return null

  return {
    objetivo: perfil.objetivo,
    percentualPratica: perfil.percentualPratica,
    prazoData: perfil.prazoData && dataParaTexto(perfil.prazoData),
    prazoDescricao: perfil.prazoDescricao,
    configurado: perfil.configuradoEm !== null,
  }
}

export async function salvar(usuarioId: number, dados: DadosPerfil) {
  await repositorio.salvar(usuarioId, {
    ...dados,
    prazoData: dados.prazoData ? textoParaData(dados.prazoData) : null,
  })
  return buscar(usuarioId)
}

export async function concluirConfiguracao(usuarioId: number) {
  const perfil = await repositorio.buscar(usuarioId)
  if (!perfil) {
    throw new ErroApp(409, 'CONFIGURACAO_INCOMPLETA', 'Responda às perguntas iniciais primeiro.')
  }
  if ((await repositorio.contarMetas(usuarioId)) === 0) {
    throw new ErroApp(409, 'CONFIGURACAO_INCOMPLETA', 'Crie pelo menos uma meta primeiro.')
  }

  await repositorio.marcarConfigurado(usuarioId)
  return buscar(usuarioId)
}
