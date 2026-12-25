import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Aviso } from './Aviso'
import { NOME_DO_APP } from './Marca'

type Props = {
  titulo: string
  descricao?: string
  acoes?: ReactNode // o botão principal da página
  abas?: Aba[]
  largura?: number // 640 para formulários, 960 para o resto
  children: ReactNode
}
type Aba = { rotulo: string; rota: string }

export const ABAS_DO_PLANO: Aba[] = [
  { rotulo: 'Metas', rota: '/metas' },
  { rotulo: 'Matérias', rota: '/materias' },
]
export const ABAS_DO_PROGRESSO: Aba[] = [
  { rotulo: 'Visão geral', rota: '/dashboard' },
  { rotulo: 'Sessões', rota: '/sessoes' },
]

// O molde de todas as páginas: título, botão principal, abas e a mesma largura de conteúdo.
export function Pagina({ titulo, descricao, acoes, abas, largura = 960, children }: Props) {
  const { pathname } = useLocation()
  return (
    <VStack gap={4} maxWidth={largura} width="100%" style={{ marginInline: 'auto' }}>
      <title>{`${titulo} | ${NOME_DO_APP}`}</title>
      <div className="cabecalho">
        <VStack gap={1}>
          <Heading level={1}>{titulo}</Heading>
          {descricao && <Text type="supporting">{descricao}</Text>}
        </VStack>
        {acoes && <div className="cabecalho-acoes">{acoes}</div>}
      </div>
      {abas && (
        // Cada aba é um link, então quem troca de página é o endereço, e não o onChange.
        <TabList value={pathname} onChange={() => {}} hasDivider aria-label={titulo}>
          {abas.map(({ rotulo, rota }) => <Tab key={rota} value={rota} label={rotulo} href={rota} />)}
        </TabList>
      )}
      {children}
    </VStack>
  )
}

// Enquanto os dados não chegam, ou quando a busca falha.
export function Carregando({ erro }: { erro?: string }) {
  if (erro) return <Aviso tipo="error" texto={erro} />
  return (
    <VStack gap={3} role="status" aria-label="Carregando">
      <Skeleton height={32} width="40%" />
      <Skeleton height={96} index={1} />
      <Skeleton height={96} index={2} />
    </VStack>
  )
}

// Um cartão com título. "lado" aparece na mesma linha do título, à direita.
export function Secao({ titulo, lado, children }: { titulo: string; lado?: ReactNode; children: ReactNode }) {
  return (
    <Card padding={4} role="region" aria-label={titulo}>
      <VStack gap={3}>
        <HStack gap={3} wrap="wrap" justify="between" align="center">
          <Heading level={3} accessibilityLevel={2}>{titulo}</Heading>
          {lado}
        </HStack>
        {children}
      </VStack>
    </Card>
  )
}
