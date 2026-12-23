import {
  dataParaTexto,
  emBrasilia,
  inicioDaSemana,
  somarDias,
  textoParaData,
} from '../../dominio/datas.js'
import { cabeEm } from '../../dominio/horarios.js'
import { livresNoDia } from '../../dominio/plano.js'
import { alcancou, semanasSeguidas, somarPorMateria } from '../../dominio/progresso.js'
import { resumirDias, resumirMaterias, resumirSemanas } from '../../dominio/resumo.js'
import { ErroApp } from '../../middlewares/erros.js'
import { listarFeitas } from '../sessoes/sessoes.servico.js'
import * as repositorio from './metas.repositorio.js'
import { carregarSemana } from './metas.servico.js'

const UM_ANO = 52 // semanas
const NADA = { teoria: 0, pratica: 0 }

// O painel: o planejado, o realizado e o que foi alcançado. Nada disso fica salvo;
// é calculado a cada pedido a partir das sessões.
export async function buscarSemana(usuarioId: number, inicio: string) {
  const [semana, sessoes] = await Promise.all([
    carregarSemana(usuarioId, inicio),
    listarFeitas(usuarioId, inicio, somarDias(inicio, 7)),
  ])
  const realizado = somarPorMateria(sessoes)

  const metas = semana.metas.map((meta) => {
    const feito = realizado.get(meta.materiaId) ?? NADA
    return {
      ...meta,
      realizadoTeoria: feito.teoria,
      realizadoPratica: feito.pratica,
      alcancada: alcancou(meta, feito),
      // Um imprevisto ou uma mudança na grade pode ter tirado o horário de um bloco.
      blocos: meta.blocos.map((bloco) => ({
        ...bloco,
        disponivel: cabeEm(bloco, livresNoDia(bloco.data, semana.agenda)),
      })),
    }
  })

  // O que foi estudado sem meta também aparece.
  const semMeta = [...realizado]
    .filter(([materiaId]) => !metas.some((meta) => meta.materiaId === materiaId))
    .map(([materiaId, feito]) => ({
      materiaId,
      materia: sessoes.find((sessao) => sessao.materiaId === materiaId)!.materia,
      realizadoTeoria: feito.teoria,
      realizadoPratica: feito.pratica,
    }))

  return { inicio, metas, semMeta }
}

// Copia o plano mais recente para a semana atual, se ela ainda estiver vazia.
export async function preparar(usuarioId: number, inicio: string) {
  if (inicio !== inicioDaSemana(emBrasilia(new Date()).data)) {
    throw new ErroApp(400, 'DADOS_INVALIDOS', 'Só dá para preparar a semana atual.')
  }

  const { agenda, metas } = await carregarSemana(usuarioId, inicio)
  const ultima = await repositorio.buscarUltimaSemana(usuarioId, textoParaData(inicio))
  if (metas.length > 0 || !ultima) return buscarSemana(usuarioId, inicio)

  const diferenca =
    (textoParaData(inicio).getTime() - ultima.semanaInicio.getTime()) / (24 * 60 * 60 * 1000)
  const modelo = await repositorio.listarAtivasDaSemana(usuarioId, ultima.semanaInicio)

  await repositorio.copiarPlano(
    usuarioId,
    textoParaData(inicio),
    modelo.map((meta) => ({
      materiaId: meta.materiaId,
      minutosTeoria: meta.minutosTeoria,
      minutosPratica: meta.minutosPratica,
      blocos: meta.blocos
        .map(({ inicioMinuto, fimMinuto, tipo, data }) => ({
          inicioMinuto,
          fimMinuto,
          tipo,
          data: somarDias(dataParaTexto(data), diferenca),
        }))
        .filter((bloco) => cabeEm(bloco, livresNoDia(bloco.data, agenda)))
        .map((bloco) => ({ ...bloco, data: textoParaData(bloco.data) })),
    })),
  )
  return buscarSemana(usuarioId, inicio)
}

// As sessões e metas das últimas semanas, até a atual, no formato dos cálculos.
async function carregarPeriodo(usuarioId: number, desde: string, atual: string) {
  const depois = somarDias(atual, 7)
  const [sessoes, metas] = await Promise.all([
    listarFeitas(usuarioId, desde, depois),
    repositorio.listarDesde(usuarioId, textoParaData(desde), textoParaData(depois)),
  ])
  return {
    sessoes,
    metas: metas.map(({ semanaInicio, materia, ...meta }) => ({
      ...meta,
      semanaInicio: dataParaTexto(semanaInicio),
      materia: materia.nome,
    })),
  }
}

export async function historico(usuarioId: number) {
  const hoje = emBrasilia(new Date()).data
  const atual = inicioDaSemana(hoje)
  const { sessoes, metas } = await carregarPeriodo(usuarioId, somarDias(atual, -UM_ANO * 7), atual)

  // As últimas 12 semanas, da mais nova para a mais antiga, sem as vazias.
  const semanas = resumirSemanas(sessoes, metas, somarDias(atual, -12 * 7), 12)
    .reverse()
    .filter((semana) => semana.metas > 0 || semana.diasEstudados > 0)
    .map(({ minutosTeoria, minutosPratica, ...semana }) => ({
      ...semana,
      minutosRealizados: minutosTeoria + minutosPratica,
    }))

  return { semanasSeguidas: semanasSeguidas(sessoes, hoje), semanas }
}

// Os números do dashboard. "quantas" conta com a semana atual.
export async function dashboard(usuarioId: number, quantas: number) {
  const hoje = emBrasilia(new Date()).data
  const atual = inicioDaSemana(hoje)
  const inicio = somarDias(atual, -7 * (quantas - 1))
  // Busca um ano porque a sequência de semanas não depende do período escolhido.
  const ano = await carregarPeriodo(usuarioId, somarDias(atual, -UM_ANO * 7), atual)
  const sessoes = ano.sessoes.filter((sessao) => emBrasilia(sessao.inicio).data >= inicio)
  const metas = ano.metas.filter((meta) => meta.semanaInicio >= inicio)

  return {
    inicio,
    semanasSeguidas: semanasSeguidas(ano.sessoes, hoje),
    semanas: resumirSemanas(sessoes, metas, inicio, quantas),
    dias: resumirDias(sessoes),
    materias: resumirMaterias(sessoes, metas),
  }
}
