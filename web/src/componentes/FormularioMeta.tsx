import { useState } from 'react'
import { Grid } from '@astryxdesign/core/Grid'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import type { Materia } from '../api/materias'
import type { Minutos } from '../api/metas'
import { erroSe, Formulario } from './Formulario'

type Props = {
  materias?: Materia[] // as opções ao criar; ausente ao editar
  minutos?: Minutos
  aoSalvar: (minutos: Minutos, materiaId: number) => Promise<unknown>
  aoCancelar: () => void
}

export function FormularioMeta({ materias, minutos, aoSalvar, aoCancelar }: Props) {
  const [materiaId, setMateriaId] = useState(String(materias?.[0]?.id ?? ''))
  // A tela usa horas; o servidor, minutos inteiros.
  const [teoria, setTeoria] = useState((minutos?.minutosTeoria ?? 0) / 60)
  const [pratica, setPratica] = useState((minutos?.minutosPratica ?? 0) / 60)
  const vazia = teoria + pratica === 0

  return (
    <Formulario
      textoBotao={materias ? 'Adicionar meta' : 'Salvar'}
      valido={!vazia}
      aoEnviar={() =>
        aoSalvar({ minutosTeoria: Math.round(teoria * 60), minutosPratica: Math.round(pratica * 60) }, Number(materiaId))
      }
      aoCancelar={aoCancelar}
    >
      {(tentou) => (
        <>
          {materias && (
            <Selector
              label="Matéria" value={materiaId} onChange={(id) => setMateriaId(id ?? '')}
              options={materias.map((materia) => ({ value: String(materia.id), label: materia.nome }))}
            />
          )}
          <Grid columns={2} gap={3}>
            <NumberInput
              label="Horas de teoria" units="h" min={0} max={100} step={0.25}
              value={teoria} onChange={setTeoria}
              status={erroSe(tentou && vazia, 'Informe horas de teoria ou de prática.')}
            />
            <NumberInput
              label="Horas de prática" units="h" min={0} max={100} step={0.25}
              value={pratica} onChange={setPratica}
            />
          </Grid>
        </>
      )}
    </Formulario>
  )
}
