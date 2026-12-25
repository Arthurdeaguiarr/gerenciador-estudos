import type { Atividade, Materia, TipoAtividade } from './api/materias'
import type { Meta } from './api/metas'
import type { Sessao } from './api/sessoes'

export type Sugestao = Atividade & { materia: string }

// O que falta de cada meta. Passar do planejado em uma não desconta de outra.
export function faltaNaMeta(meta: Meta) {
  return Math.max(0, meta.minutosTeoria + meta.minutosPratica - meta.realizadoTeoria - meta.realizadoPratica)
}

// A atividade para começar agora: da meta em que falta mais tempo e do tipo que falta mais.
// Sem meta em aberto, a estudada há menos tempo.
export function sugerirAtividade(materias: Materia[], metas: Meta[], sessoes: Sessao[]): Sugestao | undefined {
  const ultimaVez = (id: number) =>
    sessoes.filter((sessao) => sessao.atividadeId === id).map((sessao) => sessao.inicio).sort().at(-1) ?? ''
  const atividades = materias
    .filter((materia) => !materia.arquivadaEm)
    .flatMap((materia) => materia.atividades.map((atividade) => ({ ...atividade, materia: materia.nome, materiaId: materia.id })))
    .sort((a, b) => ultimaVez(b.id).localeCompare(ultimaVez(a.id)))

  const abertas = metas.filter((meta) => faltaNaMeta(meta) > 0).sort((a, b) => faltaNaMeta(b) - faltaNaMeta(a))
  for (const meta of abertas) {
    const daMateria = atividades.filter((atividade) => atividade.materiaId === meta.materiaId)
    const faltaTeoria = meta.minutosTeoria - meta.realizadoTeoria
    const faltaPratica = meta.minutosPratica - meta.realizadoPratica
    const tipo: TipoAtividade = faltaTeoria > faltaPratica ? 'TEORIA' : 'PRATICA'
    const escolhida = daMateria.find((atividade) => atividade.tipo === tipo) ?? daMateria[0]
    if (escolhida) return escolhida // uma matéria ainda sem atividade passa para a próxima meta
  }
  return atividades[0]
}
