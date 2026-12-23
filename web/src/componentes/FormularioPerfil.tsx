import { useState } from 'react'
import { Slider } from '@astryxdesign/core/Slider'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { salvarPerfil, type Perfil } from '../api/perfil'
import { Aviso } from './Aviso'
import { CampoData } from './CamposDeTempo'
import { erroSe, Formulario } from './Formulario'
import { Secao } from './Pagina'

type Props = { perfil: Perfil | null; aoSalvar: (perfil: Perfil) => void }

export function FormularioPerfil({ perfil, aoSalvar }: Props) {
  const [objetivo, setObjetivo] = useState(perfil?.objetivo ?? '')
  const [pratica, setPratica] = useState(perfil?.percentualPratica ?? 50)
  const [prazoDescricao, setPrazoDescricao] = useState(perfil?.prazoDescricao ?? '')
  const [prazoData, setPrazoData] = useState(perfil?.prazoData ?? '')
  const [aviso, setAviso] = useState('')

  async function salvar() {
    setAviso('')
    aoSalvar(
      await salvarPerfil({
        objetivo,
        percentualPratica: pratica,
        // Campo vazio vira null: sem prazo.
        prazoData: prazoData || null,
        prazoDescricao: prazoDescricao || null,
      }),
    )
    setAviso('Respostas salvas.')
  }

  return (
    <Secao titulo="Objetivo">
      <Formulario textoBotao="Salvar respostas" valido={objetivo.trim() !== ''} aoEnviar={salvar}>
        {(tentou) => (
          <>
            <TextArea
              label="O que você quer estudar e com qual objetivo?" htmlName="objetivo" htmlMaxLength={2000}
              value={objetivo} onChange={setObjetivo} status={erroSe(tentou && !objetivo.trim())}
            />
            <Slider
              label="Quanto do tempo deve ir para prática?"
              description={`${pratica}% prática e ${100 - pratica}% teoria`}
              step={5} value={pratica} onChange={setPratica}
              formatValue={(valor) => `${valor}% prática`}
            />
            <TextInput
              label="Existe algum prazo?" description="Prova, entrega ou candidatura." isOptional
              htmlName="prazoDescricao" value={prazoDescricao} onChange={setPrazoDescricao}
            />
            <CampoData rotulo="Data do prazo" valor={prazoData} aoMudar={setPrazoData} opcional />
          </>
        )}
      </Formulario>
      <Aviso tipo="success" texto={aviso} />
    </Secao>
  )
}
