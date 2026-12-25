import { ehErroPrisma } from '../../banco.js'
import type { TipoAtividade } from '../../generated/prisma/client.js'
import { emBrasilia, textoParaData } from '../../dominio/datas.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as repositorio from './materias.repositorio.js'

export function listar(usuarioId: number) {
  return repositorio.listar(usuarioId)
}

export async function criar(usuarioId: number, nome: string) {
  try {
    return await repositorio.criar(usuarioId, nome)
  } catch (erro) {
    throw await traduzirErroMateria(erro, usuarioId, nome)
  }
}

export async function atualizar(
  usuarioId: number,
  id: number,
  dados: { nome?: string; arquivada?: boolean },
) {
  let arquivadaEm: Date | null | undefined // undefined = não mexer
  if (dados.arquivada === true) arquivadaEm = new Date()
  if (dados.arquivada === false) arquivadaEm = null

  try {
    const materia = await repositorio.atualizar(usuarioId, id, { nome: dados.nome, arquivadaEm })
    if (dados.arquivada) {
      const { data, minuto } = emBrasilia(new Date())
      await repositorio.excluirBlocosFuturos(usuarioId, id, { data: textoParaData(data), minuto })
    }
    return materia
  } catch (erro) {
    throw await traduzirErroMateria(erro, usuarioId, dados.nome)
  }
}

export async function criarAtividade(
  usuarioId: number,
  materiaId: number,
  dados: { nome: string; tipo: TipoAtividade },
) {
  try {
    return await repositorio.criarAtividade(usuarioId, materiaId, dados)
  } catch (erro) {
    throw traduzirErroAtividade(erro, 'Matéria não encontrada.')
  }
}

export async function atualizarAtividade(
  usuarioId: number,
  id: number,
  dados: { nome?: string; tipo?: TipoAtividade },
) {
  // Trocar o tipo passaria as horas já estudadas de teoria para prática, ou o contrário.
  const atual = await repositorio.buscarAtividade(usuarioId, id)
  if (atual && dados.tipo && dados.tipo !== atual.tipo && atual._count.sessoes > 0) {
    throw new ErroApp(
      409,
      'ATIVIDADE_COM_SESSOES',
      'Esta atividade tem sessões registradas e não pode mudar de tipo. Crie outra atividade.',
    )
  }

  try {
    return await repositorio.atualizarAtividade(usuarioId, id, dados)
  } catch (erro) {
    throw traduzirErroAtividade(erro, 'Atividade não encontrada.')
  }
}

export async function excluirAtividade(usuarioId: number, id: number) {
  try {
    await repositorio.excluirAtividade(usuarioId, id)
  } catch (erro) {
    throw traduzirErroAtividade(erro, 'Atividade não encontrada.')
  }
}

// As funções abaixo trocam um erro do banco por um que o usuário entende.
// O que não for previsto volta como veio e vira um erro 500.

async function traduzirErroMateria(erro: unknown, usuarioId: number, nome?: string) {
  if (ehErroPrisma(erro, 'NAO_ENCONTRADO')) {
    return new ErroApp(404, 'NAO_ENCONTRADO', 'Matéria não encontrada.')
  }
  if (ehErroPrisma(erro, 'REPETIDO') && nome) {
    const existente = await repositorio.buscarPorNome(usuarioId, nome)
    // O código próprio permite à tela oferecer o desarquivamento.
    return existente?.arquivadaEm
      ? new ErroApp(409, 'MATERIA_ARQUIVADA', 'Já existe uma matéria arquivada com este nome.')
      : new ErroApp(409, 'NOME_EM_USO', 'Já existe uma matéria com este nome.')
  }
  return erro
}

function traduzirErroAtividade(erro: unknown, mensagemNaoEncontrado: string) {
  if (ehErroPrisma(erro, 'NAO_ENCONTRADO')) {
    return new ErroApp(404, 'NAO_ENCONTRADO', mensagemNaoEncontrado)
  }
  if (ehErroPrisma(erro, 'REPETIDO')) {
    return new ErroApp(409, 'NOME_EM_USO', 'Esta matéria já tem uma atividade com este nome.')
  }
  if (ehErroPrisma(erro, 'EM_USO')) {
    return new ErroApp(
      409,
      'ATIVIDADE_COM_SESSOES',
      'Esta atividade tem sessões registradas e não pode ser excluída.',
    )
  }
  return erro
}
