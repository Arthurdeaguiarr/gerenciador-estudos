import { AudioLines } from 'lucide-react'
import { Heading } from '@astryxdesign/core/Heading'

// O nome do app. Para trocar, mude aqui e no web/index.html.
export const NOME_DO_APP = 'Cadência'

// O símbolo e o nome, nas telas de entrada. Quem é título da tela é o "Entrar".
export function Marca() {
  return (
    <span className="marca">
      <AudioLines size={20} aria-hidden />
      <Heading level={2}>{NOME_DO_APP}</Heading>
    </span>
  )
}
