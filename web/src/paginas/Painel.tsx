import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { CalendarX2 } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Usuario } from '../api/auth'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/metas'
import { listarSessoes, type Sessao } from '../api/sessoes'
import { AgendaSemana, type BlocoDaAgenda } from '../componentes/AgendaSemana'
import { Aviso } from '../componentes/Aviso'
import { ContinuarEstudando } from '../componentes/ContinuarEstudando'
import { Carregando, Pagina, Secao } from '../componentes/Pagina'
import { DetalhesDoDia } from '../componentes/DetalhesDoDia'
import { Arco, DiasDaSemana } from '../componentes/ResumoSemana'
import { diaEMes, hojeEmBrasilia, inicioDaSemana, paraLocal, somarDias } from '../datas'
import { duracao } from '../horas'

type Dados = {
  semana: api.Semana
  historico: Awaited<ReturnType<typeof api.buscarHistorico>>
  materias: Materia[]
  sessoes: Sessao[] // desta semana
  anteriores: Sessao[] // da semana passada
  emAndamento: Sessao | null
}

export function Painel({ usuario }: { usuario: Usuario }) {
  const inicio = inicioDaSemana(hojeEmBrasilia())
  const [dia, setDia] = useState(hojeEmBrasilia()) // o escolhido no calendário
  const [dados, setDados] = useState<Dados>()
  const [erro, setErro] = useState('')
  const navegar = useNavigate()

  useEffect(() => {
    Promise.all([
      api.prepararSemana(inicio),
      api.buscarHistorico(),
      listarMaterias(),
      listarSessoes(inicio),
      listarSessoes(somarDias(inicio, -7)),
    ]).then(
      ([semana, historico, materias, atual, passada]) =>
        setDados({
          semana, historico, materias,
          sessoes: atual.sessoes, anteriores: passada.sessoes, emAndamento: atual.emAndamento,
        }),
      (e: Error) => setErro(e.message),
    )
  }, [inicio])

  const titulo = `Olá, ${usuario.nome}`
  const descricao = `Semana de ${diaEMes(inicio)} a ${diaEMes(somarDias(inicio, 6))}`
  if (!dados) {
    return <Pagina titulo={titulo} descricao={descricao}><Carregando erro={erro} /></Pagina>
  }

  const { semana, historico, materias, sessoes, anteriores, emAndamento } = dados
  const blocos: BlocoDaAgenda[] = semana.metas
    .flatMap((meta) => meta.blocos.map((bloco) => ({ ...bloco, materia: meta.materia })))
    .sort((a, b) => a.data.localeCompare(b.data) || a.inicioMinuto - b.inicioMinuto)
  const [ultima] = historico.semanas
  const ficouFaltando = ultima?.inicio === somarDias(inicio, -7) && ultima.alcancadas < ultima.metas

  return (
    <Pagina
      titulo={titulo}
      descricao={descricao}
      acoes={
        <Button
          label="Surgiu um imprevisto" icon={<Icon icon={CalendarX2} />}
          onClick={() => navegar('/agente', { state: { imprevisto: true } })}
        />
      }
    >
      {ficouFaltando && (
        <Aviso
          tipo="info"
          texto={`Na semana passada, você alcançou ${ultima.alcancadas} de ${ultima.metas} metas.`}
          acao={
            <Button
              size="sm" label="Pedir um ajuste ao agente"
              onClick={() =>
                navegar('/agente', {
                  state: { texto: 'Não cumpri todas as metas da semana passada. Sugira um plano mais realista para a próxima semana.' },
                })
              }
            />
          }
        />
      )}

      <Card padding={6}>
        <VStack gap={8}>
          <DiasDaSemana inicio={inicio} sessoes={sessoes} escolhido={dia} aoEscolher={setDia} />
          <Grid columns={{ minWidth: 260, max: 2 }} gap={8} align="start">
            <ResumoDaSemana semana={semana} />
            {emAndamento && dia === hojeEmBrasilia() ? (
              <EstudandoAgora sessao={emAndamento} />
            ) : (
              <DetalhesDoDia
                dia={dia} sessoes={sessoes} blocos={blocos}
                proximo={blocos.find((bloco) => bloco.futuro && bloco.disponivel)}
              />
            )}
          </Grid>
        </VStack>
      </Card>

      {!emAndamento && <ContinuarEstudando materias={materias} sessoes={[...sessoes, ...anteriores]} />}

      {blocos.length > 0 && (
        <Secao titulo="Agenda" acoes={<Button size="sm" variant="ghost" label="Ajustar horários" href="/metas" />}>
          <AgendaSemana inicio={inicio} blocos={blocos} />
        </Secao>
      )}

      <Secao titulo="Metas" acoes={<Button size="sm" variant="ghost" label="Ver o dashboard" href="/dashboard" />}>
        <MetasDaSemana semana={semana} />
      </Secao>
    </Pagina>
  )
}

function ResumoDaSemana({ semana }: { semana: api.Semana }) {
  const planejado = semana.metas.reduce((soma, meta) => soma + meta.minutosTeoria + meta.minutosPratica, 0)
  const realizado = [...semana.metas, ...semana.semMeta].reduce(
    (soma, item) => soma + item.realizadoTeoria + item.realizadoPratica,
    0,
  )
  const alcancadas = semana.metas.filter((meta) => meta.alcancada).length

  return (
    <VStack gap={2} align="center">
      <Arco feito={realizado} total={planejado}>
        <Heading level={2}>Estudo da semana</Heading>
        <span className="arco-numero">{duracao(realizado)}</span>
        <Text color="secondary" hasTabularNumbers>
          {planejado > 0 ? `de ${duracao(planejado)} planejadas` : 'sem metas nesta semana'}
        </Text>
      </Arco>
      {semana.metas.length > 0 && (
        <Text color="secondary" hasTabularNumbers>
          {alcancadas} de {semana.metas.length} {semana.metas.length === 1 ? 'meta alcançada' : 'metas alcançadas'}
        </Text>
      )}
    </VStack>
  )
}

function EstudandoAgora({ sessao }: { sessao: Sessao }) {
  return (
    <VStack gap={3}>
      <Heading level={2}>Estudando agora</Heading>
      <VStack gap={0.5}>
        <Text type="large" weight="semibold">{sessao.materia}</Text>
        <Text color="secondary">{sessao.atividade}, desde {paraLocal(sessao.inicio).slice(11)}</Text>
      </VStack>
      <HStack>
        <Button variant="primary" label="Ver o cronômetro" href="/sessoes" />
      </HStack>
    </VStack>
  )
}

function MetasDaSemana({ semana }: { semana: api.Semana }) {
  if (semana.metas.length + semana.semMeta.length === 0) {
    return (
      <EmptyState
        title="Nenhuma meta nesta semana" description="Defina quantas horas você quer estudar em cada matéria."
        actions={<Button label="Criar uma meta" href="/metas" />}
      />
    )
  }
  return (
    <Grid columns={{ minWidth: 280, max: 2 }} columnGap={8} rowGap={6}>
      {semana.metas.map((meta) => {
        const planejado = meta.minutosTeoria + meta.minutosPratica
        const realizado = meta.realizadoTeoria + meta.realizadoPratica
        return (
          <VStack key={meta.id} gap={2}>
            <HStack justify="between" align="center" gap={2}>
              <Heading level={3}>{meta.materia}</Heading>
              <Text hasTabularNumbers>{duracao(realizado)} de {duracao(planejado)}</Text>
            </HStack>
            <ProgressBar
              label={`Progresso de ${meta.materia}`} isLabelHidden
              value={Math.min(realizado, planejado)} max={planejado}
            />
            <Text type="supporting" hasTabularNumbers>
              {porTipo('Teoria', meta.realizadoTeoria, meta.minutosTeoria)}{' '}
              {porTipo('Prática', meta.realizadoPratica, meta.minutosPratica)}
            </Text>
            {meta.alcancada && (
              <HStack gap={1} align="center">
                <Icon icon="success" color="success" size="sm" />
                <Text weight="semibold">Alcançada</Text>
              </HStack>
            )}
          </VStack>
        )
      })}
      {semana.semMeta.map((item) => (
        <VStack key={item.materiaId} gap={1}>
          <Heading level={3}>{item.materia}</Heading>
          <Text color="secondary" hasTabularNumbers>
            {duracao(item.realizadoTeoria + item.realizadoPratica)} estudados, sem meta nesta semana
          </Text>
        </VStack>
      ))}
    </Grid>
  )
}

// Um tipo sem nada planejado nem estudado não aparece.
function porTipo(nome: string, realizado: number, planejado: number) {
  return realizado + planejado > 0 && `${nome}: ${duracao(realizado)} de ${duracao(planejado)}.`
}
