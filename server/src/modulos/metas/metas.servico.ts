import { ehErroPrisma } from '../../banco.js'
import { dataParaTexto, emBrasilia, somarDias, textoParaData } from '../../dominio/datas.js'
import { conferirBlocos, ehFuturo, type Agenda, type Bloco } from '../../dominio/plano.js'
import { emFila } from '../../fila.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as agenda from '../agenda/agenda.repositorio.js'
import * as repositorio from './metas.repositorio.js'

type MetaDoBanco = NonNullable<Awaited<ReturnType<typeof repositorio.buscar>>>

// O que as regras do plano precisam saber sobre uma semana, em um formato sem Date.
export async function carregarSemana(usuarioId: number, semanaInicio: string) {
  const inicio = textoParaData(semanaInicio)
  const [grade, indisponibilidades, metas] = await Promise.all([
    agenda.listarDisponibilidade(usuarioId),
    agenda.listarIndisponibilidades(usuarioId, inicio, textoParaData(somarDias(semanaInicio, 6))),
    repositorio.listarDaSemana(usuarioId, inicio),
  ])
  const agendaDaSemana: Agenda = {
    semanaInicio,
    agora: emBrasilia(new Date()),
    grade,
    indisponibilidades: indisponibilidades.map((h) => ({ ...h, data: dataParaTexto(h.data) })),
  }
  return { agenda: agendaDaSemana, metas: metas.map(paraResposta) }
}

export async function criar(
  usuarioId: number,
  dados: repositorio.Minutos & { materiaId: number; semanaInicio: string },
) {
  const { materiaId, semanaInicio, ...minutos } = dados
  conferirTotal(minutos)

  const materia = await repositorio.buscarMateria(usuarioId, materiaId)
  if (!materia) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Matéria não encontrada.')
  if (materia.arquivadaEm) {
    throw new ErroApp(409, 'MATERIA_ARQUIVADA', 'Desarquive a matéria antes de criar uma meta.')
  }

  try {
    return paraResposta(
      await repositorio.criar(materiaId, textoParaData(semanaInicio), minutos),
    )
  } catch (erro) {
    if (ehErroPrisma(erro, 'REPETIDO')) {
      throw new ErroApp(409, 'META_REPETIDA', 'Esta matéria já tem uma meta nesta semana.')
    }
    throw erro
  }
}

export async function atualizar(
  usuarioId: number,
  id: number,
  dados: Partial<repositorio.Minutos>,
) {
  const meta = await buscarMeta(usuarioId, id)
  const minutos = {
    minutosTeoria: dados.minutosTeoria ?? meta.minutosTeoria,
    minutosPratica: dados.minutosPratica ?? meta.minutosPratica,
  }
  conferirTotal(minutos)
  return paraResposta(await repositorio.atualizar(usuarioId, id, minutos))
}

export async function excluir(usuarioId: number, id: number) {
  await buscarMeta(usuarioId, id)
  await repositorio.excluir(usuarioId, id)
}

export function distribuir(usuarioId: number, metaId: number, blocos: Bloco[]) {
  return emFila(usuarioId, () => conferirEDistribuir(usuarioId, metaId, blocos))
}

async function conferirEDistribuir(usuarioId: number, metaId: number, blocos: Bloco[]) {
  const meta = await buscarMeta(usuarioId, metaId)
  const semana = await carregarSemana(usuarioId, dataParaTexto(meta.semanaInicio))
  const { agora } = semana.agenda

  // Tudo o que continua no plano: as outras metas e o que desta já começou.
  const mantidos = semana.metas.flatMap((outra) =>
    outra.blocos.filter((bloco) => outra.id !== metaId || !bloco.futuro),
  )
  const [problema] = conferirBlocos(blocos, mantidos, semana.agenda)
  if (problema) throw new ErroApp(400, 'DADOS_INVALIDOS', problema)

  await repositorio.substituirBlocosFuturos(
    usuarioId,
    metaId,
    { data: textoParaData(agora.data), minuto: agora.minuto },
    blocos.map((bloco) => ({ ...bloco, data: textoParaData(bloco.data) })),
  )
  return paraResposta(await buscarMeta(usuarioId, metaId))
}

async function buscarMeta(usuarioId: number, id: number) {
  const meta = await repositorio.buscar(usuarioId, id)
  if (!meta) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Meta não encontrada.')
  return meta
}

function conferirTotal(minutos: repositorio.Minutos) {
  if (minutos.minutosTeoria + minutos.minutosPratica === 0) {
    throw new ErroApp(400, 'DADOS_INVALIDOS', 'Informe algum tempo de teoria ou de prática.')
  }
}

// O formato que vai para o navegador. "futuro" diz quais blocos ainda podem mudar.
function paraResposta(meta: MetaDoBanco) {
  const agora = emBrasilia(new Date())
  return {
    id: meta.id,
    materiaId: meta.materiaId,
    materia: meta.materia.nome,
    minutosTeoria: meta.minutosTeoria,
    minutosPratica: meta.minutosPratica,
    blocos: meta.blocos.map((doBanco) => {
      const bloco = { ...doBanco, data: dataParaTexto(doBanco.data) }
      return { ...bloco, futuro: ehFuturo(bloco, agora) }
    }),
  }
}
