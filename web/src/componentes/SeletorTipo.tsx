import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import type { TipoAtividade } from '../api/materias'

type Props = { valor: TipoAtividade; aoMudar: (tipo: TipoAtividade) => void }

export function SeletorTipo({ valor, aoMudar }: Props) {
  return (
    <SegmentedControl label="Tipo" value={valor} onChange={(tipo) => aoMudar(tipo as TipoAtividade)}>
      <SegmentedControlItem value="TEORIA" label="Teoria" />
      <SegmentedControlItem value="PRATICA" label="Prática" />
    </SegmentedControl>
  )
}

export function nomeDoTipo(tipo: TipoAtividade) {
  return tipo === 'TEORIA' ? 'Teoria' : 'Prática'
}
