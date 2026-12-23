import { dataParaTexto, emBrasilia, inicioDaSemana, textoParaData } from '../../dominio/datas.js'
import { temSobreposicao, type Intervalo } from '../../dominio/horarios.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as repositorio from './agenda.repositorio.js'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export function listarDisponibilidade(usuarioId: number) {
  return repositorio.listarDisponibilidade(usuarioId)
}

export async function substituirDisponibilidade(
  usuarioId: number,
  horarios: repositorio.Horario[],
) {
  DIAS.forEach((nome, i) => {
    // A lista começa em 0 e o dia da semana em 1 (domingo).
    const doDia = horarios.filter((horario) => horario.diaSemana === i + 1)
    if (temSobreposicao(doDia)) {
      throw new ErroApp(400, 'DADOS_INVALIDOS', `Há horários sobrepostos em: ${nome}.`)
    }
  })

  await repositorio.substituirDisponibilidade(usuarioId, horarios)
  return repositorio.listarDisponibilidade(usuarioId)
}

// Os horários perdidos desta semana em diante.
export async function listarIndisponibilidades(usuarioId: number) {
  const inicio = inicioDaSemana(emBrasilia(new Date()).data)
  const lista = await repositorio.listarIndisponibilidades(usuarioId, textoParaData(inicio))
  return lista.map((horario) => ({ ...horario, data: dataParaTexto(horario.data) }))
}

export async function criarIndisponibilidade(
  usuarioId: number,
  dados: Intervalo & { data: string },
) {
  if (dados.data < emBrasilia(new Date()).data) {
    throw new ErroApp(400, 'DADOS_INVALIDOS', 'Informe um dia a partir de hoje.')
  }
  const criada = await repositorio.criarIndisponibilidade(usuarioId, {
    ...dados,
    data: textoParaData(dados.data),
  })
  return { ...criada, data: dados.data }
}

export async function excluirIndisponibilidade(usuarioId: number, id: number) {
  if (!(await repositorio.excluirIndisponibilidade(usuarioId, id))) {
    throw new ErroApp(404, 'NAO_ENCONTRADO', 'Horário não encontrado.')
  }
}
