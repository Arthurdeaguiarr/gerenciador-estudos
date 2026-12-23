import type { ReactNode } from 'react'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'

type Props = { titulo: string; descricao?: string; aoFechar: () => void; children: ReactNode }

// Quem usa decide quando mostrar: {aberta && <Janela ...>}. Assim o formulário
// de dentro sempre começa do zero.
export function Janela({ titulo, descricao, aoFechar, children }: Props) {
  return (
    <Dialog isOpen purpose="form" width={520} maxHeight="90dvh" onOpenChange={(aberta) => !aberta && aoFechar()}>
      <Layout
        header={<DialogHeader title={titulo} subtitle={descricao} onOpenChange={aoFechar} />}
        content={<LayoutContent>{children}</LayoutContent>}
      />
    </Dialog>
  )
}
