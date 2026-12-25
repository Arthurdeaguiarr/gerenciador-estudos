import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { buscarDisponibilidade, type Horario } from '../api/disponibilidade'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/metas'
import type { Perfil } from '../api/perfil'
import { CartaoMeta } from '../componentes/CartaoMeta'
import { FormularioMeta } from '../componentes/FormularioMeta'
import { ResumoDoPlano } from '../componentes/ResumoDoPlano'
import { Janela } from '../componentes/Janela'
import { ABAS_DO_PLANO, Carregando, Pagina } from '../componentes/Pagina'
import { diaEMes, hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'

export function Metas({ perfil }: { perfil: Perfil | null }) {
  const semanaAtual = inicioDaSemana(hojeEmBrasilia())
  const [inicio, setInicio] = useState(semanaAtual)
  const [semana, setSemana] = useState<api.Semana>()
  const [materias, setMaterias] = useState<Materia[]>()
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [erro, setErro] = useState('')
  const [criando, setCriando] = useState(false)

  useEffect(() => {
    Promise.all([listarMaterias(), buscarDisponibilidade()]).then(
      ([listaMaterias, listaHorarios]) => {
        setMaterias(listaMaterias.filter((materia) => !materia.arquivadaEm))
        setHorarios(listaHorarios)
      },
      (e: Error) => setErro(e.message),
    )
  }, [])

  useEffect(() => {
    // Se a semana mudar antes da resposta chegar, a resposta antiga é ignorada.
    let atual = true
    api.buscarSemana(inicio).then(
      (resposta) => atual && setSemana(resposta),
      (e: Error) => atual && setErro(e.message),
    )
    return () => {
      atual = false
    }
  }, [inicio])

  // Guarda a semana escolhida agora, para a resposta de uma anterior não tomar o lugar dela.
  const escolhida = useRef(inicio)
  escolhida.current = inicio

  async function executar(acao: () => Promise<unknown>) {
    await acao()
    const resposta = await api.buscarSemana(inicio)
    if (escolhida.current === inicio) setSemana(resposta)
  }

  function trocarSemana(novoInicio: string) {
    if (novoInicio === inicio) return
    setErro('')
    setSemana(undefined)
    setInicio(novoInicio)
  }

  const semMeta =
    materias?.filter((materia) => !semana?.metas.some((meta) => meta.materiaId === materia.id)) ?? []
  const botaoNova = (
    <Button size="lg" variant="primary" label="Nova meta" icon={<Icon icon={Plus} />} onClick={() => setCriando(true)} />
  )

  return (
    <Pagina
      titulo="Plano"
      abas={ABAS_DO_PLANO}
      descricao={`Semana de ${diaEMes(inicio)} a ${diaEMes(somarDias(inicio, 6))}`}
      acoes={semana && semana.metas.length > 0 && semMeta.length > 0 && botaoNova}
    >
      <HStack>
        <SegmentedControl label="Semana" value={inicio} onChange={trocarSemana}>
          <SegmentedControlItem value={semanaAtual} label="Esta semana" />
          <SegmentedControlItem value={somarDias(semanaAtual, 7)} label="Próxima" />
        </SegmentedControl>
      </HStack>
      {semana && materias ? (
        <PlanoDaSemana {...{ semana, materias, horarios, perfil, executar, botaoNova }} />
      ) : (
        <Carregando erro={erro} />
      )}
      {semana && criando && (
        <Janela titulo="Nova meta" aoFechar={() => setCriando(false)}>
          <FormularioMeta
            materias={semMeta}
            aoCancelar={() => setCriando(false)}
            aoSalvar={async (minutos, materiaId) => {
              await executar(() => api.criarMeta({ ...minutos, materiaId, semanaInicio: semana.inicio }))
              setCriando(false)
            }}
          />
        </Janela>
      )}
    </Pagina>
  )
}

type PropsPlano = {
  semana: api.Semana
  materias: Materia[]
  horarios: Horario[]
  perfil: Perfil | null
  executar: (acao: () => Promise<unknown>) => Promise<void>
  botaoNova: ReactNode
}

function PlanoDaSemana({ semana, materias, horarios, perfil, executar, botaoNova }: PropsPlano) {
  if (materias.length === 0) {
    return (
      <EmptyState
        headingLevel={2} title="Comece pelas matérias" description="Cada meta é de uma matéria."
        actions={<Button variant="primary" label="Adicionar matéria" href="/materias" />}
      />
    )
  }
  if (semana.metas.length === 0) {
    return (
      <EmptyState
        headingLevel={2} title="Nenhuma meta nesta semana" actions={botaoNova}
        description="Defina quantas horas de teoria e de prática você quer em cada matéria."
      />
    )
  }

  return (
    <>
      <ResumoDoPlano metas={semana.metas} horarios={horarios} perfil={perfil} />
      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        {semana.metas.map((meta) => (
          <CartaoMeta key={meta.id} meta={meta} semanaInicio={semana.inicio} horarios={horarios} executar={executar} />
        ))}
      </Grid>
    </>
  )
}
