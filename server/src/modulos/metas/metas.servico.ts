import { ehErroPrisma } from '../../banco.js'
import {
  dataParaTexto,
  diaDaSemana,
  emBrasilia,
  somarDias,
  textoParaData,
} from '../../dominio/datas.js'
import { cabeEm, horariosLivres, temSobreposicao } from '../../dominio/horarios.js'
import type { TipoAtividade } from '../../generated/prisma/client.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as agenda from '../agenda/agenda.repositorio.js'
import * as repositorio from './metas.repositorio.js'

export type DadosBloco = {
  data: string
  inicioMinuto: number
  fimMinuto: number
  tipo: TipoAtividade
}

type Agora = ReturnType<typeof emBrasilia>
type MetaDoBanco = NonNullable<Awaited<ReturnType<typeof repositorio.buscar>>>

export async function buscarSemana(usuarioId: number, semanaInicio: string) {
  const metas = await repositorio.listarDaSemana(usuarioId, textoParaData(semanaInicio))
  return { inicio: semanaInicio, metas: metas.map(paraResposta) }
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

export async function distribuir(usuarioId: number, metaId: number, blocos: DadosBloco[]) {
  const agora = emBrasilia(new Date())
  const meta = await buscarMeta(usuarioId, metaId)
  const semanaInicio = dataParaTexto(meta.semanaInicio)
  const semanaFim = somarDias(semanaInicio, 6)

  for (const bloco of blocos) {
    if (bloco.data < semanaInicio || bloco.data > semanaFim) {
      throw blocoInvalido(bloco, 'está fora da semana da meta')
    }
    if (!ehFuturo(bloco, agora)) throw blocoInvalido(bloco, 'já passou')
  }

  const [grade, indisponibilidades, metasDaSemana] = await Promise.all([
    agenda.listarDisponibilidade(usuarioId),
    agenda.listarIndisponibilidades(usuarioId, meta.semanaInicio, textoParaData(semanaFim)),
    repositorio.listarDaSemana(usuarioId, meta.semanaInicio),
  ])

  // Tudo o que continua no plano: as outras metas e o que desta já começou.
  const mantidos = metasDaSemana.flatMap((outra) =>
    outra.blocos
      .map((bloco) => ({ ...bloco, data: dataParaTexto(bloco.data) }))
      .filter((bloco) => outra.id !== metaId || !ehFuturo(bloco, agora)),
  )

  for (const bloco of blocos) {
    const livres = horariosLivres(
      grade.filter((horario) => horario.diaSemana === diaDaSemana(bloco.data)),
      indisponibilidades.filter((horario) => dataParaTexto(horario.data) === bloco.data),
    )
    if (!cabeEm(bloco, livres)) throw blocoInvalido(bloco, 'está fora dos seus horários livres')

    const outros = [...mantidos, ...blocos].filter(
      (outro) => outro !== bloco && outro.data === bloco.data,
    )
    if (outros.some((outro) => temSobreposicao([bloco, outro]))) {
      throw blocoInvalido(bloco, 'se sobrepõe a outro')
    }
  }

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

// Datas no formato "2026-12-23" podem ser comparadas como texto.
function ehFuturo(bloco: { data: string; inicioMinuto: number }, agora: Agora) {
  if (bloco.data !== agora.data) return bloco.data > agora.data
  return bloco.inicioMinuto >= agora.minuto
}

function blocoInvalido(bloco: DadosBloco, motivo: string) {
  const [, mes, dia] = bloco.data.split('-')
  const hora = String(Math.floor(bloco.inicioMinuto / 60)).padStart(2, '0')
  const minuto = String(bloco.inicioMinuto % 60).padStart(2, '0')
  return new ErroApp(
    400,
    'DADOS_INVALIDOS',
    `O horário de ${dia}/${mes} às ${hora}:${minuto} ${motivo}.`,
  )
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
