import { DateInput } from '@astryxdesign/core/DateInput'
import { DateTimeInput } from '@astryxdesign/core/DateTimeInput'
import { TimeInput } from '@astryxdesign/core/TimeInput'
import type { ComponentProps } from 'react'
import { erroSe } from './Formulario'

// O app guarda dia e hora como texto simples, e '' é "vazio". O Astryx usa tipos
// próprios e undefined. A conversão entre os dois fica só neste arquivo.
type Hora = ComponentProps<typeof TimeInput>['value']
type Dia = ComponentProps<typeof DateInput>['value']
type DiaEHora = ComponentProps<typeof DateTimeInput>['value']

type Props = {
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
  erro?: ReturnType<typeof erroSe>
}

export function CampoHora({ rotulo, valor, aoMudar, erro }: Props) {
  return (
    <TimeInput label={rotulo} placeholder="Horário" hourFormat="24h" value={(valor || undefined) as Hora} onChange={(v) => aoMudar(v ?? '')} status={erro} />
  )
}

export function CampoData({ rotulo, valor, aoMudar, erro, minimo, opcional }: Props & { minimo?: string; opcional?: boolean }) {
  return (
    <DateInput
      label={rotulo}
      value={(valor || undefined) as Dia}
      onChange={(v) => aoMudar(v ?? '')}
      min={minimo as Dia}
      isOptional={opcional}
      hasClear={opcional}
      status={erro}
    />
  )
}

export function CampoDataHora({ rotulo, valor, aoMudar, erro }: Props) {
  return (
    <DateTimeInput label={rotulo} hourFormat="24h" value={(valor || undefined) as DiaEHora} onChange={(v) => aoMudar(v ?? '')} status={erro} />
  )
}
