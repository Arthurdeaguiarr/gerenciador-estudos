import { useState, type FormEvent } from 'react'
import { Campo } from './Campo'

type Props = {
  rotulo: string
  textoBotao: string
  nomeInicial?: string
  aoSalvar: (nome: string) => Promise<boolean> // true = salvou
  aoCancelar?: () => void
}

export function FormularioMateria({ rotulo, textoBotao, nomeInicial, aoSalvar, aoCancelar }: Props) {
  const [salvando, setSalvando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    // Guardado antes do await: depois dele, currentTarget já não existe.
    const formulario = evento.currentTarget
    setSalvando(true)
    const salvou = await aoSalvar(String(new FormData(formulario).get('nome')))
    setSalvando(false)
    if (salvou) formulario.reset()
  }

  return (
    <form className="linha" onSubmit={enviar}>
      <Campo rotulo={rotulo} name="nome" defaultValue={nomeInicial} maxLength={100} required />
      <button disabled={salvando}>{textoBotao}</button>
      {aoCancelar && (
        <button type="button" className="secundario" onClick={aoCancelar}>Cancelar</button>
      )}
    </form>
  )
}
