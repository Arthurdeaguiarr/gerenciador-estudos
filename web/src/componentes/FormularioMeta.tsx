import { useState, type FormEvent } from 'react'
import type { Materia } from '../api/materias'
import type { Minutos } from '../api/metas'
import { Campo } from './Campo'

type Props = {
  materias?: Materia[] // as opções ao criar; ausente ao editar
  minutos?: Minutos
  aoSalvar: (minutos: Minutos, materiaId: number) => Promise<boolean> // true = salvou
  aoCancelar?: () => void
}

export function FormularioMeta({ materias, minutos, aoSalvar, aoCancelar }: Props) {
  const [salvando, setSalvando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const dados = new FormData(formulario)
    // A tela usa horas; o servidor, minutos inteiros.
    const lerHoras = (nome: string) => Math.round(Number(dados.get(nome)) * 60)

    setSalvando(true)
    const salvou = await aoSalvar(
      { minutosTeoria: lerHoras('teoria'), minutosPratica: lerHoras('pratica') },
      Number(dados.get('materiaId')),
    )
    setSalvando(false)
    if (salvou) formulario.reset()
  }

  const campoHoras = { type: 'number', min: 0, max: 100, step: 0.25, required: true }

  return (
    <form className="linha" onSubmit={enviar}>
      {materias && (
        <label className="campo">
          Matéria
          <select name="materiaId" required>
            {materias.map((materia) => (
              <option key={materia.id} value={materia.id}>{materia.nome}</option>
            ))}
          </select>
        </label>
      )}
      <Campo rotulo="Teoria (horas)" name="teoria" defaultValue={(minutos?.minutosTeoria ?? 0) / 60} {...campoHoras} />
      <Campo rotulo="Prática (horas)" name="pratica" defaultValue={(minutos?.minutosPratica ?? 0) / 60} {...campoHoras} />
      <button disabled={salvando}>{materias ? 'Adicionar meta' : 'Salvar'}</button>
      {aoCancelar && (
        <button type="button" className="secundario" onClick={aoCancelar}>Cancelar</button>
      )}
    </form>
  )
}
