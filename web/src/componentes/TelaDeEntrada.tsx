import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/VStack'
import '../estilos/menu.css'
import { Marca, NOME_DO_APP } from './Marca'

// O fundo comum de Entrar e Criar conta.
export function TelaDeEntrada({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="entrada">
      <title>{`${titulo} | ${NOME_DO_APP}`}</title>
      <Marca />
      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={2} accessibilityLevel={1}>{titulo}</Heading>
          {children}
        </VStack>
      </Card>
    </main>
  )
}
