import { z } from 'zod'
import { dataParaTexto, somarDias, textoParaData } from '../../dominio/datas.js'
import { conferirPlano } from '../../dominio/plano.js'
import { somarPorMateria } from '../../dominio/progresso.js'
import { emFila } from '../../fila.js'
import { ErroApp } from '../../middlewares/erros.js'
import { ERRO_FIM, esquemaSemana, terminaDepois } from '../../validacao.js'
import * as materias from '../materias/materias.repositorio.js'
import { carregarSemana } from '../metas/metas.servico.js'
import { listarFeitas } from '../sessoes/sessoes.servico.js'
import * as repositorio from './propostas.repositorio.js'

const minutos = z.int().min(0).max(10080)

// Vale para o que a IA envia e, de novo, para o que foi lido do banco.
export const esquemaProposta = z.object({
  tipo: z
    .enum(['PLANO_INICIAL', 'ALTERACAO', 'IMPREVISTO', 'PROXIMA_SEMANA'])
    .describe('PLANO_INICIAL no primeiro acesso; PROXIMA_SEMANA ao ajustar a semana seguinte'),
  semanaInicio: esquemaSemana.describe('Domingo em que a semana começa, AAAA-MM-DD'),
  metas: z
    .array(z.object({ materiaId: z.int(), minutosTeoria: minutos, minutosPratica: minutos }))
    .min(1)
    .max(50)
    .describe('Total da semana por matéria, incluindo o já estudado. 0 e 0 tira a matéria do plano'),
  blocos: z
    .array(
      z
        .object({
          materiaId: z.int(),
          data: z.iso.date().describe('AAAA-MM-DD'),
          inicioMinuto: z.int().min(0).max(1439).describe('Minutos desde a meia-noite: 19h30 = 1170'),
          fimMinuto: z.int().min(1).max(1440),
          tipo: z.enum(['TEORIA', 'PRATICA']),
        })
        .refine(terminaDepois, ERRO_FIM),
    )
    .max(200),
  resumo: z.string().trim().min(1).max(1000).describe('Uma ou duas frases para o usuário, em português. Não cite totais: a tela já mostra'),
})

type Conteudo = z.infer<typeof esquemaProposta>

export async function criar(usuarioId: number, conteudo: Conteudo) {
  const problemas = (await conferir(usuarioId, conteudo)).problemas
  if (problemas.length > 0) return { problemas }

  await repositorio.criar(usuarioId, {
    tipo: conteudo.tipo,
    semanaInicio: textoParaData(conteudo.semanaInicio),
    conteudo,
  })
  return { proposta: await buscarPendente(usuarioId) }
}

export async function buscarPendente(usuarioId: number) {
  const proposta = await repositorio.buscarPendente(usuarioId)
  if (!proposta) return null

  const conteudo = esquemaProposta.parse(proposta.conteudo)
  const nomes = new Map((await materias.listar(usuarioId)).map((m) => [m.id, m.nome]))
  return {
    id: proposta.id,
    semanaInicio: dataParaTexto(proposta.semanaInicio),
    resumo: conteudo.resumo,
    metas: conteudo.metas.map((meta) => ({
      ...meta,
      materia: nomes.get(meta.materiaId) ?? 'Matéria removida',
      blocos: conteudo.blocos
        .filter((bloco) => bloco.materiaId === meta.materiaId)
        .sort((a, b) => a.data.localeCompare(b.data) || a.inicioMinuto - b.inicioMinuto),
    })),
  }
}

export async function recusar(usuarioId: number, id: number) {
  if (!(await repositorio.recusar(usuarioId, id))) throw naoEncontrada()
}

export function confirmar(usuarioId: number, id: number) {
  return emFila(usuarioId, () => conferirEConfirmar(usuarioId, id))
}

async function conferirEConfirmar(usuarioId: number, id: number) {
  const proposta = await repositorio.buscarPendente(usuarioId)
  if (proposta?.id !== id) throw naoEncontrada()

  // O plano pode ter ficado velho: o horário passou, houve estudo ou um imprevisto.
  const conteudo = esquemaProposta.parse(proposta.conteudo)
  const { problemas, agora } = await conferir(usuarioId, conteudo)
  if (problemas.length > 0) {
    throw new ErroApp(
      409,
      'PROPOSTA_VENCIDA',
      `Esta proposta não vale mais. ${problemas[0]} Peça uma nova ao agente.`,
    )
  }

  const gravou = await repositorio.confirmar(
    usuarioId,
    id,
    proposta.semanaInicio,
    { data: textoParaData(agora.data), minuto: agora.minuto },
    conteudo.metas.map((meta) => ({
      ...meta,
      blocos: conteudo.blocos
        .filter((bloco) => bloco.materiaId === meta.materiaId)
        .map(({ data, inicioMinuto, fimMinuto, tipo }) => ({
          data: textoParaData(data),
          inicioMinuto,
          fimMinuto,
          tipo,
        })),
    })),
  )
  if (!gravou) throw naoEncontrada()
}

async function conferir(usuarioId: number, plano: Conteudo) {
  const [semana, lista, sessoes] = await Promise.all([
    carregarSemana(usuarioId, plano.semanaInicio),
    materias.listar(usuarioId),
    listarFeitas(usuarioId, plano.semanaInicio, somarDias(plano.semanaInicio, 7)),
  ])

  // Das matérias da proposta, ficam os blocos que já começaram; das outras, todos.
  const naProposta = new Set(plano.metas.map((meta) => meta.materiaId))
  const mantidos = semana.metas.flatMap((meta) =>
    meta.blocos.filter((bloco) => !naProposta.has(meta.materiaId) || !bloco.futuro),
  )
  const ativas = lista.filter((materia) => !materia.arquivadaEm).map((materia) => materia.id)

  return {
    agora: semana.agenda.agora,
    problemas: conferirPlano(plano, mantidos, semana.agenda, ativas, somarPorMateria(sessoes)),
  }
}

function naoEncontrada() {
  return new ErroApp(404, 'NAO_ENCONTRADO', 'Não há proposta aguardando resposta.')
}
