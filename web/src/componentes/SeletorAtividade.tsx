import { Selector } from '@astryxdesign/core/Selector'
import type { Materia } from '../api/materias'
import { nomeDoTipo } from './SeletorTipo'

type Props = { rotulo?: string; materias: Materia[]; valor: string; aoMudar: (id: string) => void }

// Todas as atividades das matérias, com o nome da matéria na frente.
export function SeletorAtividade({ rotulo = 'Atividade', materias, valor, aoMudar }: Props) {
  return (
    <Selector
      label={rotulo}
      value={valor}
      onChange={(id) => aoMudar(id ?? '')}
      options={materias.flatMap((materia) =>
        materia.atividades.map((atividade) => ({
          value: String(atividade.id),
          label: `${materia.nome}: ${atividade.nome}`,
          description: nomeDoTipo(atividade.tipo),
        })),
      )}
    />
  )
}

export function primeiraAtividade(materias: Materia[]) {
  return String(materias.flatMap((materia) => materia.atividades)[0]?.id ?? '')
}
