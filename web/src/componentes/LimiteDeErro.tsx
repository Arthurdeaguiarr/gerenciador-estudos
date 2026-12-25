import { Component, type ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'

// Sem isto, um erro ao desenhar a página deixa a tela em branco. O caso mais comum é uma
// versão nova do app no ar: a aba aberta pede um arquivo que não existe mais, e recarregar
// resolve. O React só oferece este recurso em classes, não em funções.
export class LimiteDeErro extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  render() {
    if (!this.state.falhou) return this.props.children
    return (
      <AppShell contentPadding={4} variant="wash">
        <EmptyState
          headingLevel={1} title="Não foi possível abrir esta página"
          description="O app pode ter sido atualizado. Recarregue para continuar."
          actions={<Button variant="primary" label="Recarregar" onClick={() => window.location.reload()} />}
        />
      </AppShell>
    )
  }
}
