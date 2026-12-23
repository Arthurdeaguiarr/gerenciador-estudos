import { useState, type FormEvent } from 'react'
import type { Atividade, DadosAtividade, TipoAtividade } from '../api/materias'
import { Campo } from './Campo'

type Props = {
  atividade?: Atividade // presente ao editar, ausente ao criar
  aoSalvar: (dados: DadosAtividade) => Promise<boolean> // true = salvou
  aoCancelar: () => void
}

export function FormularioAtividade({ atividade, aoSalvar, aoCancelar }: Props) {
  const [salvando, setSalvando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    setSalvando(true)
    const salvou = await aoSalvar({
      nome: String(dados.get('nome')),
      tipo: dados.get('tipo') as TipoAtividade,
    })
    setSalvando(false)
    if (salvou) aoCancelar() // fecha o formulário
  }

  return (
    <form className="linha" onSubmit={enviar}>
      <Campo rotulo="Atividade" name="nome" defaultValue={atividade?.nome} maxLength={150} required autoFocus />
      <label className="campo">
        Tipo
        <select name="tipo" defaultValue={atividade?.tipo ?? 'TEORIA'}>
          <option value="TEORIA">Teoria</option>
          <option value="PRATICA">Prática</option>
        </select>
      </label>
      <button disabled={salvando}>Salvar</button>
      <button type="button" className="secundario" onClick={aoCancelar}>Cancelar</button>
    </form>
  )
}
