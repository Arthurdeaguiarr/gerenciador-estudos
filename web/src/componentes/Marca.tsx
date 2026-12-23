import { AudioLines } from 'lucide-react'

// O nome do app. Para trocar, mude aqui e no web/index.html.
export const NOME_DO_APP = 'Cadência'

export function Marca() {
  return (
    <span className="marca">
      <AudioLines size={20} aria-hidden />
      {NOME_DO_APP}
    </span>
  )
}
