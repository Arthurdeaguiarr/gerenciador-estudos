import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import '../estilos/menu.css'
import { Marca, NOME_DO_APP } from './Marca'

// O fundo comum de Entrar e Criar conta.
export function TelaDeEntrada({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <VStack gap={6} maxWidth={400} width="100%" paddingBlock={10} style={{ marginInline: 'auto' }}>
      <title>{`${titulo} | ${NOME_DO_APP}`}</title>
      <VStack gap={1}>
        <Marca />
        <Text as="p" color="secondary">Um plano semanal que cabe na sua rotina e muda quando ela muda.</Text>
      </VStack>
      <Card padding={6}>
        <VStack gap={5}>
          <Heading level={1}>{titulo}</Heading>
          {children}
        </VStack>
      </Card>
    </VStack>
  )
}
