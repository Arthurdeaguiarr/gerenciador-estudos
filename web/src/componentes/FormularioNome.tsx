import { useState } from 'react'
import { TextInput } from '@astryxdesign/core/TextInput'
import { erroSe, Formulario } from './Formulario'

type Props = {
  rotulo: string
  textoBotao: string
  inicial?: string
  aoSalvar: (nome: string) => Promise<unknown>
  aoCancelar?: () => void
}

// Um campo só: serve para criar e para renomear uma matéria.
export function FormularioNome({ rotulo, textoBotao, inicial = '', aoSalvar, aoCancelar }: Props) {
  const [nome, setNome] = useState(inicial)
  return (
    <Formulario textoBotao={textoBotao} valido={nome.trim() !== ''} aoEnviar={() => aoSalvar(nome)} aoCancelar={aoCancelar}>
      {(tentou) => (
        <TextInput
          label={rotulo} htmlName="nome" hasAutoFocus value={nome} onChange={setNome}
          status={erroSe(tentou && !nome.trim())}
        />
      )}
    </Formulario>
  )
}
