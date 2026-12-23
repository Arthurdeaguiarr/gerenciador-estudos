import { temSobreposicao } from '../../dominio/horarios.js'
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
