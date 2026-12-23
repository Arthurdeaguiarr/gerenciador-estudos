import { useEffect, useState } from 'react'
import { CalendarCheck, Clock, Hammer, Target, type LucideIcon } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { buscarDashboard, type Dashboard as Dados, type ResumoMateria, type ResumoSemana } from '../api/dashboard'
import type { Perfil } from '../api/perfil'
import { Aviso } from '../componentes/Aviso'
import { BarraDaMateria, ColunasPorSemana, Constancia, Legenda } from '../componentes/Graficos'
import { Carregando, Pagina } from '../componentes/Pagina'
import { diaEMes } from '../datas'
import { duracao } from '../horas'

export function Dashboard({ perfil }: { perfil: Perfil | null }) {
  const [periodo, setPeriodo] = useState('12') // em semanas
  const [dados, setDados] = useState<Dados>()
  const [erro, setErro] = useState('')

  useEffect(() => {
    let atual = true // se o período mudar antes da resposta, a antiga é ignorada
    setErro('')
    buscarDashboard(Number(periodo)).then(
      (novos) => atual && setDados(novos),
      (e: Error) => atual && setErro(e.message),
    )
    return () => {
      atual = false
    }
  }, [periodo])

  return (
    <Pagina
      titulo="Dashboard"
      descricao={dados && `De ${diaEMes(dados.inicio)} até hoje, com a semana atual.`}
      acoes={
        <SegmentedControl label="Período" value={periodo} onChange={setPeriodo}>
          <SegmentedControlItem value="4" label="4 semanas" />
          <SegmentedControlItem value="12" label="12 semanas" />
          <SegmentedControlItem value="26" label="6 meses" />
        </SegmentedControl>
      }
    >
      {dados && <Aviso tipo="error" texto={erro} />}
      {dados ? <Conteudo dados={dados} perfil={perfil} /> : <Carregando erro={erro} />}
    </Pagina>
  )
}

function Conteudo({ dados, perfil }: { dados: Dados; perfil: Perfil | null }) {
  const { semanas, materias, semanasSeguidas } = dados
  const temEspaco = useMediaQuery('(min-width: 600px)')
  if (materias.length === 0) {
    return (
      <EmptyState
        headingLevel={2} title="Nada estudado neste período"
        description="Registre uma sessão ou crie uma meta para acompanhar seu progresso aqui."
        actions={<Button variant="primary" label="Registrar estudo" href="/sessoes" />}
      />
    )
  }

  // Soma uma coluna de todas as semanas.
  const somar = (campo: 'minutosTeoria' | 'minutosPratica' | 'metas' | 'alcancadas' | 'diasEstudados') =>
    semanas.reduce((soma, semana) => soma + semana[campo], 0)
  const pratica = somar('minutosPratica')
  const total = pratica + somar('minutosTeoria')
  const metas = somar('metas')
  const dias = somar('diasEstudados')
  const maximo = Math.max(...materias.map((m) => m.minutosTeoria + m.minutosPratica))

  return (
    <>
      <Grid columns={{ minWidth: 150, max: 4 }} gap={6}>
        <Numero icone={Clock} titulo="Tempo de estudo" valor={duracao(total)} detalhe={`${duracao(Math.round(total / semanas.length))} por semana, em média`} />
        <Numero
          icone={Target} titulo="Metas alcançadas"
          valor={metas > 0 ? `${somar('alcancadas')} de ${metas}` : 'Sem metas'}
          detalhe={metas > 0 ? `${Math.round((somar('alcancadas') / metas) * 100)}% das metas do período` : 'Crie uma meta para acompanhar'}
        />
        <Numero
          icone={Hammer} titulo="Prática"
          valor={total > 0 ? `${Math.round((pratica / total) * 100)}%` : '0%'}
          detalhe={perfil ? `Você quer ${perfil.percentualPratica}%` : `${duracao(pratica)} no total`}
        />
        <Numero
          icone={CalendarCheck} titulo="Dias de estudo"
          valor={String(dias)}
          detalhe={semanasSeguidas === 1 ? '1 semana seguida' : `${semanasSeguidas} semanas seguidas`}
        />
      </Grid>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" align="center" wrap="wrap" gap={2}>
            <Heading level={2}>Tempo por semana</Heading>
            <Legenda comPlanejado={semanas.some((semana) => semana.minutosPlanejados > 0)} />
          </HStack>
          <ColunasPorSemana semanas={semanas} />
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        <Card padding={5} height="100%">
          <VStack gap={4}>
            <Heading level={2}>Constância</Heading>
            <Constancia inicio={dados.inicio} semanas={semanas.length} dias={dados.dias} />
          </VStack>
        </Card>
        <Card padding={5} height="100%">
          <VStack gap={4}>
            <HStack justify="between" align="center" wrap="wrap" gap={2}>
              <Heading level={2}>Por matéria</Heading>
              <Legenda comPlanejado={false} />
            </HStack>
            <VStack gap={5}>
              {materias.map((materia) => <LinhaDaMateria key={materia.materiaId} materia={materia} maximo={maximo} />)}
            </VStack>
          </VStack>
        </Card>
      </Grid>

      <Collapsible trigger="Ver os números de cada semana" defaultIsOpen={false}>
        <Table
          data={[...semanas].reverse()} // a mais nova primeiro
          idKey="inicio"
          density="compact"
          columns={[
            { key: 'inicio', header: 'Semana', renderCell: (s) => diaEMes(s.inicio) },
            { key: 'minutosPratica', header: 'Prática', renderCell: (s) => duracao(s.minutosPratica) },
            { key: 'minutosTeoria', header: 'Teoria', renderCell: (s) => duracao(s.minutosTeoria) },
            { key: 'minutosPlanejados', header: 'Plano', renderCell: (s) => duracao(s.minutosPlanejados) },
            { key: 'alcancadas', header: 'Metas', renderCell: (s) => (s.metas > 0 ? `${s.alcancadas} de ${s.metas}` : '0') },
            // No celular não cabem seis colunas; o total de dias está nos números do topo.
            ...(temEspaco ? [{ key: 'diasEstudados', header: 'Dias', renderCell: (s: ResumoSemana) => s.diasEstudados }] : []),
          ]}
        />
      </Collapsible>
    </>
  )
}

type PropsNumero = { icone: LucideIcon; titulo: string; valor: string; detalhe: string }

function Numero({ icone: Icone, titulo, valor, detalhe }: PropsNumero) {
  return (
    <VStack gap={2} align="center" style={{ textAlign: 'center' }}>
      <span className="numero-icone"><Icone size={20} aria-hidden /></span>
      <VStack align="center">
        <Text type="display-3" weight="semibold">{valor}</Text>
        <Text weight="semibold">{titulo}</Text>
        <Text type="supporting">{detalhe}</Text>
      </VStack>
    </VStack>
  )
}

function LinhaDaMateria({ materia, maximo }: { materia: ResumoMateria; maximo: number }) {
  return (
    <VStack gap={1}>
      <HStack justify="between" align="center" gap={2}>
        <Text weight="semibold">{materia.materia}</Text>
        <Text hasTabularNumbers>{duracao(materia.minutosTeoria + materia.minutosPratica)}</Text>
      </HStack>
      <BarraDaMateria materia={materia} maximo={maximo} />
      <Text type="supporting">
        {materia.metas === 0
          ? 'Sem metas neste período'
          : `${materia.alcancadas} de ${materia.metas} ${materia.metas === 1 ? 'meta alcançada' : 'metas alcançadas'}`}
      </Text>
    </VStack>
  )
}
