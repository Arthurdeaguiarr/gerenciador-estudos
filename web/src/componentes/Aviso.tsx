import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'

type Props = { tipo: 'error' | 'success' | 'warning' | 'info'; texto: string; acao?: ReactNode }

// Texto vazio = nada na tela. O Banner já avisa o leitor de tela; role="alert"
// faz os erros serem lidos na hora.
export function Aviso({ tipo, texto, acao }: Props) {
  if (!texto) return null
  return <Banner status={tipo} title={texto} endContent={acao} role={tipo === 'error' ? 'alert' : undefined} />
}
