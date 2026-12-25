import type { ReactNode } from 'react'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'

type Props = { titulo: string; descricao?: string; aoFechar: () => void; children: ReactNode }

// Abre no meio da tela no computador e presa embaixo no celular.
// Quem usa decide quando mostrar: {aberta && <Janela ...>}. Assim o formulário
// de dentro sempre começa do zero.
export function Janela({ titulo, descricao, aoFechar, children }: Props) {
  const celular = useMediaQuery('(max-width: 599px)')
  return (
    <Dialog
      isOpen purpose="form" maxHeight="90dvh" width={celular ? '100%' : 440}
      padding={5}
      style={celular ? { maxWidth: '100%' } : undefined} // sem isto, o Astryx deixa uma margem
      position={celular ? { bottom: 0, start: 0, end: 0 } : undefined}
      onOpenChange={(aberta) => !aberta && aoFechar()}
    >
      <Layout
        header={<DialogHeader title={titulo} subtitle={descricao} hasDivider={false} onOpenChange={aoFechar} />}
        content={<LayoutContent>{children}</LayoutContent>}
      />
    </Dialog>
  )
}
