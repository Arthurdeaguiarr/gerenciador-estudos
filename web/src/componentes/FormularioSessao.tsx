import { useState } from 'react'
import type { Materia } from '../api/materias'
import type { DadosSessao, Sessao } from '../api/sessoes'
import { paraInstante, paraLocal } from '../datas'
import { CampoDataHora } from './CamposDeTempo'
import { erroSe, Formulario } from './Formulario'
import { primeiraAtividade, SeletorAtividade } from './SeletorAtividade'

type Props = {
  materias: Materia[]
  sessao?: Sessao // presente ao editar
  aoSalvar: (dados: DadosSessao) => Promise<unknown>
  aoCancelar: () => void
}

export function FormularioSessao({ materias, sessao, aoSalvar, aoCancelar }: Props) {
  const inicioOriginal = sessao ? paraLocal(sessao.inicio) : ''
  const fimOriginal = sessao?.fim ? paraLocal(sessao.fim) : ''
  const [atividadeId, setAtividadeId] = useState(sessao ? String(sessao.atividadeId) : primeiraAtividade(materias))
  const [inicio, setInicio] = useState(inicioOriginal)
  const [fim, setFim] = useState(fimOriginal)

  function salvar() {
    return aoSalvar({
      atividadeId: Number(atividadeId),
      // O campo não mostra os segundos. Se não mudou, vale o horário exato que já existia.
      inicio: sessao && inicio === inicioOriginal ? sessao.inicio : paraInstante(inicio),
      fim: sessao?.fim && fim === fimOriginal ? sessao.fim : paraInstante(fim),
    })
  }

  return (
    <Formulario
      textoBotao={sessao ? 'Salvar' : 'Registrar'}
      valido={inicio !== '' && fim !== ''}
      aoEnviar={salvar}
      aoCancelar={aoCancelar}
    >
      {(tentou) => (
        <>
          <SeletorAtividade materias={materias} valor={atividadeId} aoMudar={setAtividadeId} />
          <CampoDataHora rotulo="Início" valor={inicio} aoMudar={setInicio} erro={erroSe(tentou && !inicio, 'Informe o dia e a hora.')} />
          <CampoDataHora rotulo="Fim" valor={fim} aoMudar={setFim} erro={erroSe(tentou && !fim, 'Informe o dia e a hora.')} />
        </>
      )}
    </Formulario>
  )
}
