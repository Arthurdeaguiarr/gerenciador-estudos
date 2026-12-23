import { diaDaSemana, somarDias } from './datas.js'
import { cabeEm, horariosLivres, temSobreposicao, type Intervalo } from './horarios.js'
import { quantoFalta, type Realizado, type Tipo } from './progresso.js'

// As regras de um plano, usadas na edição manual e nas propostas do agente.
// Cada função devolve a lista de problemas; lista vazia quer dizer que está tudo certo.

export type Bloco = Intervalo & { data: string; tipo: Tipo }
export type Agora = { data: string; minuto: number }

export type Agenda = {
  semanaInicio: string
  agora: Agora
  grade: (Intervalo & { diaSemana: number })[]
  indisponibilidades: (Intervalo & { data: string })[]
}

export type Plano = {
  semanaInicio: string
  metas: { materiaId: number; minutosTeoria: number; minutosPratica: number }[]
  blocos: (Bloco & { materiaId: number })[]
}

// Datas no formato "2026-12-23" podem ser comparadas como texto.
export function ehFuturo(bloco: { data: string; inicioMinuto: number }, agora: Agora) {
  if (bloco.data !== agora.data) return bloco.data > agora.data
  return bloco.inicioMinuto >= agora.minuto
}

export function livresNoDia(data: string, agenda: Pick<Agenda, 'grade' | 'indisponibilidades'>) {
  return horariosLivres(
    agenda.grade.filter((horario) => horario.diaSemana === diaDaSemana(data)),
    agenda.indisponibilidades.filter((horario) => horario.data === data),
  )
}

// "mantidos" são os blocos que continuam no plano e não podem ser sobrepostos.
export function conferirBlocos(
  blocos: Bloco[],
  mantidos: (Intervalo & { data: string })[],
  agenda: Agenda,
) {
  const semanaFim = somarDias(agenda.semanaInicio, 6)
  const problemas: string[] = []

  for (const bloco of blocos) {
    const outros = [...mantidos, ...blocos].filter(
      (outro) => outro !== bloco && outro.data === bloco.data,
    )

    let motivo: string | undefined
    if (bloco.data < agenda.semanaInicio || bloco.data > semanaFim) {
      motivo = 'está fora da semana da meta'
    } else if (!ehFuturo(bloco, agenda.agora)) {
      motivo = 'já passou'
    } else if (!cabeEm(bloco, livresNoDia(bloco.data, agenda))) {
      motivo = 'está fora dos seus horários livres'
    } else if (outros.some((outro) => temSobreposicao([bloco, outro]))) {
      motivo = 'se sobrepõe a outro'
    }

    if (motivo) problemas.push(`O horário de ${descrever(bloco)} ${motivo}.`)
  }
  return problemas
}

export function conferirPlano(
  plano: Plano,
  mantidos: (Intervalo & { data: string })[],
  agenda: Agenda,
  materiasAtivas: number[],
  realizado: Map<number, Realizado>,
) {
  if (somarDias(plano.semanaInicio, 6) < agenda.agora.data) return ['A semana já terminou.']

  const problemas: string[] = []
  const ids = plano.metas.map((meta) => meta.materiaId)

  if (new Set(ids).size !== ids.length) problemas.push('Há matéria repetida nas metas.')
  for (const id of ids) {
    if (!materiasAtivas.includes(id)) problemas.push(`A matéria ${id} não existe ou está arquivada.`)
  }
  for (const bloco of plano.blocos) {
    if (!ids.includes(bloco.materiaId)) {
      problemas.push(`O horário de ${descrever(bloco)} é de uma matéria sem meta na proposta.`)
    }
  }

  problemas.push(...conferirBlocos(plano.blocos, mantidos, agenda))

  for (const meta of plano.metas) {
    const falta = quantoFalta(meta, realizado.get(meta.materiaId) ?? { teoria: 0, pratica: 0 })
    const somar = (tipo: Tipo) =>
      plano.blocos
        .filter((bloco) => bloco.materiaId === meta.materiaId && bloco.tipo === tipo)
        .reduce((soma, bloco) => soma + bloco.fimMinuto - bloco.inicioMinuto, 0)

    const teoria = somar('TEORIA')
    const pratica = somar('PRATICA')
    if (teoria !== falta.teoria) {
      problemas.push(`Matéria ${meta.materiaId}: os blocos de teoria somam ${teoria} min, mas faltam ${falta.teoria}.`)
    }
    if (pratica !== falta.pratica) {
      problemas.push(`Matéria ${meta.materiaId}: os blocos de prática somam ${pratica} min, mas faltam ${falta.pratica}.`)
    }
  }
  return problemas
}

function descrever(bloco: { data: string; inicioMinuto: number }) {
  const [, mes, dia] = bloco.data.split('-')
  const hora = String(Math.floor(bloco.inicioMinuto / 60)).padStart(2, '0')
  const minuto = String(bloco.inicioMinuto % 60).padStart(2, '0')
  return `${dia}/${mes} às ${hora}:${minuto}`
}
