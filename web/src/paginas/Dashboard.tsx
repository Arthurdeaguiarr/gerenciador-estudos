import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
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
import { ABAS_DO_PROGRESSO, Carregando, Pagina, Secao } from '../componentes/Pagina'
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
      titulo="Progresso"
      descricao={periodo === '26' ? 'Últimos 6 meses' : `Últimas ${periodo} semanas`}
      abas={ABAS_DO_PROGRESSO}
    >
      <HStack>
        <SegmentedControl label="Período" value={periodo} onChange={setPeriodo}>
          <SegmentedControlItem value="4" label="4 semanas" />
          <SegmentedControlItem value="12" label="12 semanas" />
          <SegmentedControlItem value="26" label="6 meses" />
        </SegmentedControl>
      </HStack>
      {dados && <Aviso tipo="error" texto={erro} />}
      {dados ? <Conteudo dados={dados} perfil={perfil} /> : <Carregando erro={erro} />}
    </Pagina>
  )
}

function Conteudo({ dados, perfil }: { dados: Dados; perfil: Perfil | null }) {
  const { semanas, materias, semanasSeguidas } = dados
  const [comNumeros, setComNumeros] = useState(false) // a tabela no lugar do gráfico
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

  const estaSemana = semanas.at(-1)?.diasEstudados ?? 0

  return (
    <>
      <Text as="p" type="large" weight="normal">
        {estaSemana === 0 ? 'Você ainda não estudou nesta semana.' : `Você estudou em ${estaSemana} ${estaSemana === 1 ? 'dia' : 'dias'} nesta semana.`}
      </Text>

      <Grid columns={{ minWidth: 150, max: 4 }} gap={3}>
        <Numero titulo="Tempo de estudo" valor={duracao(total)} detalhe={`média ${duracao(Math.round(total / semanas.length))}`} />
        <Numero titulo="Metas" valor={metas > 0 ? `${somar('alcancadas')} de ${metas}` : '0'} detalhe={metas > 0 ? 'alcançadas' : 'nenhuma no período'} />
        <Numero
          titulo="Prática"
          valor={total > 0 ? `${Math.round((pratica / total) * 100)}%` : '0%'}
          detalhe={perfil ? `você quer ${perfil.percentualPratica}%` : `${duracao(pratica)} no total`}
        />
        <Numero titulo="Dias" valor={String(dias)} detalhe={semanasSeguidas === 1 ? '1 semana seguida' : `${semanasSeguidas} semanas seguidas`} />
      </Grid>

      <Secao
        titulo="Tempo por semana"
        lado={
          <Button
            size="sm" variant="ghost" aria-expanded={comNumeros} onClick={() => setComNumeros(!comNumeros)}
            label={comNumeros ? 'Ver o gráfico' : 'Ver os números'}
          />
        }
      >
        {comNumeros ? (
          <NumerosPorSemana semanas={semanas} />
        ) : (
          <>
            <ColunasPorSemana semanas={semanas} />
            <Legenda comPlanejado={semanas.some((semana) => semana.minutosPlanejados > 0)} />
          </>
        )}
      </Secao>

      <Secao titulo="Constância">
        <Constancia inicio={dados.inicio} semanas={semanas.length} dias={dados.dias} />
      </Secao>

      <Secao titulo="Por matéria">
        <VStack gap={4}>
          {materias.map((materia) => <LinhaDaMateria key={materia.materiaId} materia={materia} maximo={maximo} />)}
        </VStack>
      </Secao>
    </>
  )
}

function NumerosPorSemana({ semanas }: { semanas: ResumoSemana[] }) {
  const temEspaco = useMediaQuery('(min-width: 600px)')
  return (
    <Table
      data={[...semanas].reverse()} // a mais nova primeiro
      idKey="inicio"
      density="compact"
      columns={[
        { key: 'inicio', header: 'Início', renderCell: (s) => diaEMes(s.inicio) },
        { key: 'minutosPratica', header: 'Prática', renderCell: (s) => duracao(s.minutosPratica) },
        { key: 'minutosTeoria', header: 'Teoria', renderCell: (s) => duracao(s.minutosTeoria) },
        { key: 'minutosPlanejados', header: 'Plano', renderCell: (s) => duracao(s.minutosPlanejados) },
        { key: 'alcancadas', header: 'Metas', renderCell: (s) => (s.metas > 0 ? `${s.alcancadas} de ${s.metas}` : '0') },
        // No celular não cabem seis colunas; o total de dias está nos números do topo.
        ...(temEspaco ? [{ key: 'diasEstudados', header: 'Dias', renderCell: (s: ResumoSemana) => s.diasEstudados }] : []),
      ]}
    />
  )
}

function Numero({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe: string }) {
  return (
    <Card padding={4} height="100%">
      <VStack gap={1}>
        <Text type="supporting">{titulo}</Text>
        <Text size="xl" weight="semibold">{valor}</Text>
        <Text type="supporting">{detalhe}</Text>
      </VStack>
    </Card>
  )
}

function LinhaDaMateria({ materia, maximo }: { materia: ResumoMateria; maximo: number }) {
  return (
    <VStack gap={2}>
      <HStack justify="between" align="center" gap={2}>
        <Text>{materia.materia}</Text>
        <Text type="supporting" hasTabularNumbers>{duracao(materia.minutosTeoria + materia.minutosPratica)}</Text>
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
