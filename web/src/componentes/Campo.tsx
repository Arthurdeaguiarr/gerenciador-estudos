import type { InputHTMLAttributes } from 'react'

// Aceita tudo o que um <input> aceita, mais o rótulo e uma dica opcional.
type Props = InputHTMLAttributes<HTMLInputElement> & { rotulo: string; dica?: string }

export function Campo({ rotulo, dica, ...input }: Props) {
  return (
    <label className="campo">
      {rotulo}
      <input {...input} />
      {dica && <small>{dica}</small>}
    </label>
  )
}
