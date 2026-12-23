import type { ReactNode } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Aviso } from './Aviso'
import { NOME_DO_APP } from './Marca'

type Props = {
  titulo: string
  descricao?: string
  acoes?: ReactNode
  largura?: number // 640 para formulários, 960 para o resto
  children: ReactNode
}

// O molde de todas as páginas: título, ações e a mesma largura de conteúdo.
export function Pagina({ titulo, descricao, acoes, largura = 960, children }: Props) {
  return (
    <VStack gap={8} maxWidth={largura} width="100%" paddingBlock={6} style={{ marginInline: 'auto' }}>
      <title>{`${titulo} | ${NOME_DO_APP}`}</title>
      <HStack gap={4} wrap="wrap" justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>{titulo}</Heading>
          {descricao && <Text as="p" color="secondary">{descricao}</Text>}
        </VStack>
        {acoes && <HStack gap={2} wrap="wrap">{acoes}</HStack>}
      </HStack>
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

export function Secao({ titulo, acoes, children }: { titulo: string; acoes?: ReactNode; children: ReactNode }) {
  return (
    <VStack as="section" gap={3}>
      <HStack gap={3} wrap="wrap" justify="between" align="center">
        <Heading level={2}>{titulo}</Heading>
        {acoes}
      </HStack>
      {children}
    </VStack>
  )
}
