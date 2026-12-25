import { z } from 'zod'
import { diaDaSemana, somarDias } from '../../dominio/datas.js'
import { livresNoDia } from '../../dominio/plano.js'
import { quantoFalta } from '../../dominio/progresso.js'
import { esquemaSemana } from '../../validacao.js'
import * as materias from '../materias/materias.repositorio.js'
import { carregarSemana } from '../metas/metas.servico.js'
import { buscarSemana } from '../metas/semanas.servico.js'
import * as perfil from '../perfil/perfil.servico.js'
import type { Ferramenta } from './ia.js'
import * as propostas from './propostas.servico.js'

// Nenhuma ferramenta grava metas: o máximo é criar uma proposta.
// O usuarioId vem do login e nunca é um parâmetro que a IA possa escolher.

export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

// Não vão na descrição das ferramentas, porque o Gemini pode recusar esquemas complexos.
// Nada se perde: o Zod confere todos eles quando a resposta chega.
const LIMITES = ['pattern', 'minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength'] as const

const esquemaConsulta = z.object({
  semanaInicio: esquemaSemana.describe('Domingo em que a semana começa, AAAA-MM-DD'),
})

const esquemaPrioridade = z.object({
  minutosFaltando: z.int().min(1).describe('Quantos minutos não couberam'),
  materiaIds: z.array(z.int()).min(1).max(50).describe('As matérias entre as quais escolher'),
  pergunta: z.string().trim().min(1).max(500).describe('A pergunta ao usuário, em português'),
})

export const ferramentas: Ferramenta[] = [
  definir(
    'consultar_semana',
    'Mostra matérias ativas, metas, minutos já realizados e que faltam, blocos futuros, proporção de prática desejada e prazo. Use antes de propor um plano. Aceita semanas passadas.',
    esquemaConsulta,
  ),
  definir(
    'consultar_horarios_livres',
    'Mostra os intervalos de estudo a partir de agora, já sem os horários perdidos. Os blocos já planejados aparecem em consultar_semana e não são descontados aqui.',
    esquemaConsulta,
  ),
  definir(
    'propor_plano',
    'Cria uma proposta para o usuário confirmar; não altera o plano. Liste só as matérias que mudam: as outras metas e os blocos delas permanecem. Os blocos substituem todos os blocos futuros das matérias listadas e, por matéria e tipo, precisam somar exatamente o que falta (meta menos realizado). Se houver problemas, eles voltam para você corrigir e tentar de novo.',
    propostas.esquemaProposta,
  ),
  definir(
    'pedir_prioridade',
    'Pergunta ao usuário o que priorizar. Use quando os minutos que faltam não cabem nos horários livres.',
    esquemaPrioridade,
  ),
]

// "final" encerra a conversa desta vez: o usuário já tem o que responder.
export type Resultado =
  | { retorno: string; erro?: boolean }
  | { final: { texto: string; proposta: Awaited<ReturnType<typeof propostas.buscarPendente>> } }

export async function executar(
  usuarioId: number,
  nome: string,
  entrada: unknown,
): Promise<Resultado> {
  try {
    switch (nome) {
      case 'consultar_semana':
        return { retorno: await consultarSemana(usuarioId, esquemaConsulta.parse(entrada)) }

      case 'consultar_horarios_livres':
        return { retorno: await consultarLivres(usuarioId, esquemaConsulta.parse(entrada)) }

      case 'propor_plano': {
        const conteudo = propostas.esquemaProposta.parse(entrada)
        const { problemas, proposta } = await propostas.criar(usuarioId, conteudo)
        if (problemas) return { retorno: JSON.stringify({ problemas }), erro: true }
        return { final: { texto: conteudo.resumo, proposta } }
      }

      case 'pedir_prioridade':
        return { final: { texto: esquemaPrioridade.parse(entrada).pergunta, proposta: null } }

      default:
        return { retorno: `A ferramenta ${nome} não existe.`, erro: true }
    }
  } catch (erro) {
    // Entrada fora do formato: a IA recebe o motivo e pode corrigir.
    if (erro instanceof z.ZodError) return { retorno: z.prettifyError(erro), erro: true }
    throw erro
  }
}

async function consultarSemana(usuarioId: number, { semanaInicio }: { semanaInicio: string }) {
  const [semana, lista, respostas] = await Promise.all([
    buscarSemana(usuarioId, semanaInicio),
    materias.listar(usuarioId),
    perfil.buscar(usuarioId),
  ])
  return JSON.stringify({
    materiasAtivas: lista.filter((m) => !m.arquivadaEm).map(({ id, nome }) => ({ id, nome })),
    metas: semana.metas.map((meta) => {
      const realizado = { teoria: meta.realizadoTeoria, pratica: meta.realizadoPratica }
      return {
        materiaId: meta.materiaId,
        minutosTeoria: meta.minutosTeoria,
        minutosPratica: meta.minutosPratica,
        realizado,
        falta: quantoFalta(meta, realizado),
        alcancada: meta.alcancada,
        blocosFuturos: meta.blocos
          .filter((bloco) => bloco.futuro)
          .map(({ id: _id, futuro: _futuro, ...bloco }) => bloco),
      }
    }),
    estudadoSemMeta: semana.semMeta,
    percentualPratica: respostas?.percentualPratica,
    prazo: respostas?.prazoData && { data: respostas.prazoData, descricao: respostas.prazoDescricao },
  })
}

async function consultarLivres(usuarioId: number, { semanaInicio }: { semanaInicio: string }) {
  const { agenda } = await carregarSemana(usuarioId, semanaInicio)
  const { agora } = agenda

  const dias = [0, 1, 2, 3, 4, 5, 6]
    .map((i) => somarDias(semanaInicio, i))
    .filter((data) => data >= agora.data)
    .map((data) => ({
      data,
      dia: DIAS[diaDaSemana(data) - 1],
      intervalos: livresNoDia(data, agenda)
        // Hoje, só o que vem depois de agora.
        .map((livre) =>
          data === agora.data
            ? { ...livre, inicioMinuto: Math.max(livre.inicioMinuto, agora.minuto) }
            : livre,
        )
        .filter((livre) => livre.fimMinuto > livre.inicioMinuto),
    }))
    .filter((dia) => dia.intervalos.length > 0)

  const totalMinutos = dias
    .flatMap((dia) => dia.intervalos)
    .reduce((soma, livre) => soma + livre.fimMinuto - livre.inicioMinuto, 0)
  return JSON.stringify({ totalMinutos, dias })
}

// A descrição que a IA lê sai do mesmo esquema Zod que valida o que ela envia.
function definir(name: string, description: string, esquema: z.ZodType): Ferramenta {
  const { $schema: _versao, ...parameters } = z.toJSONSchema(esquema, {
    override: ({ jsonSchema }) => {
      for (const limite of LIMITES) delete jsonSchema[limite]
    },
  })
  return { type: 'function', name, description, parameters }
}
