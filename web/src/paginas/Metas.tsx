import { useEffect, useState, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { buscarDisponibilidade, type Horario } from '../api/disponibilidade'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/metas'
import type { Perfil } from '../api/perfil'
import { CartaoMeta } from '../componentes/CartaoMeta'
import { FormularioMeta } from '../componentes/FormularioMeta'
import { Aviso } from '../componentes/Aviso'
import { Janela } from '../componentes/Janela'
import { Carregando, Pagina } from '../componentes/Pagina'
import { DIAS, diaEMes, hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'
import { duracao, paraTexto } from '../horas'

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

  async function executar(acao: () => Promise<unknown>) {
    await acao()
    setSemana(await api.buscarSemana(inicio))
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
    <Button variant="primary" label="Nova meta" icon={<Icon icon={Plus} />} onClick={() => setCriando(true)} />
  )

  return (
    <Pagina
      titulo="Metas"
      descricao={`Semana de ${diaEMes(inicio)} a ${diaEMes(somarDias(inicio, 6))}`}
      acoes={
        <>
          <SegmentedControl label="Semana" value={inicio} onChange={trocarSemana}>
            <SegmentedControlItem value={semanaAtual} label="Esta semana" />
            <SegmentedControlItem value={somarDias(semanaAtual, 7)} label="Próxima" />
          </SegmentedControl>
          {semana && semana.metas.length > 0 && semMeta.length > 0 && botaoNova}
        </>
      }
    >
      {semana && materias ? (
        <PlanoDaSemana {...{ semana, materias, horarios, perfil, executar, botaoNova }} />
      ) : (
        <Carregando erro={erro} />
      )}
      {semana && criando && (
        <Janela titulo="Nova meta" descricao="Quantas horas você quer estudar nesta semana?" aoFechar={() => setCriando(false)}>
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
  const pratica = semana.metas.reduce((soma, meta) => soma + meta.minutosPratica, 0)
  const total = semana.metas.reduce((soma, meta) => soma + meta.minutosTeoria, pratica)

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
      <VStack gap={3}>
        {total > 0 && (
          <Text type="large" hasTabularNumbers>
            {duracao(total)} no total, com {Math.round((pratica / total) * 100)}% de prática
            {perfil && ` (você quer ${perfil.percentualPratica}%)`}.
          </Text>
        )}
        {horarios.length > 0 ? (
          <Collapsible trigger="Seus horários de estudo" defaultIsOpen={false}>
            <List density="compact">
              {horarios.map((horario) => (
                <ListItem
                  key={`${horario.diaSemana}-${horario.inicioMinuto}`}
                  label={`${DIAS[horario.diaSemana - 1]}, ${paraTexto(horario.inicioMinuto)} às ${paraTexto(horario.fimMinuto)}`}
                />
              ))}
            </List>
          </Collapsible>
        ) : (
          <Aviso
            tipo="info" texto="Informe seus horários para distribuir as metas."
            acao={<Button size="sm" label="Informar horários" href="/configuracao" />}
          />
        )}
      </VStack>
      <VStack gap={10}>
        {semana.metas.map((meta) => (
          <CartaoMeta key={meta.id} meta={meta} semanaInicio={semana.inicio} executar={executar} />
        ))}
      </VStack>
    </>
  )
}
