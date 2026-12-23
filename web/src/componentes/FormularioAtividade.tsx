import { useState } from 'react'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Atividade, DadosAtividade, TipoAtividade } from '../api/materias'
import { erroSe, Formulario } from './Formulario'
import { SeletorTipo } from './SeletorTipo'

type Props = {
  atividade?: Atividade // presente ao editar, ausente ao criar
  aoSalvar: (dados: DadosAtividade) => Promise<unknown>
  aoCancelar: () => void
}

export function FormularioAtividade({ atividade, aoSalvar, aoCancelar }: Props) {
  const [nome, setNome] = useState(atividade?.nome ?? '')
  const [tipo, setTipo] = useState<TipoAtividade>(atividade?.tipo ?? 'TEORIA')

  return (
    <Formulario textoBotao="Salvar" valido={nome.trim() !== ''} aoEnviar={() => aoSalvar({ nome, tipo })} aoCancelar={aoCancelar}>
      {(tentou) => (
        <>
          <TextInput
            label="Atividade" htmlName="nome" hasAutoFocus value={nome} onChange={setNome}
            status={erroSe(tentou && !nome.trim())}
          />
          <SeletorTipo valor={tipo} aoMudar={setTipo} />
        </>
      )}
    </Formulario>
  )
}
