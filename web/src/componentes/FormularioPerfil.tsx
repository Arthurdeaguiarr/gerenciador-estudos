import { useState, type FormEvent } from 'react'
import { salvarPerfil, type Perfil } from '../api/perfil'
import { Campo } from './Campo'

type Props = { perfil: Perfil | null; aoSalvar: (perfil: Perfil) => void }

export function FormularioPerfil({ perfil, aoSalvar }: Props) {
  const [pratica, setPratica] = useState(perfil?.percentualPratica ?? 50)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    setErro('')
    setAviso('')
    setSalvando(true)
    try {
      aoSalvar(
        await salvarPerfil({
          objetivo: String(dados.get('objetivo')),
          percentualPratica: pratica,
          // Campo vazio vira null: sem prazo.
          prazoData: String(dados.get('prazoData')) || null,
          prazoDescricao: String(dados.get('prazoDescricao')) || null,
        }),
      )
      setAviso('Respostas salvas.')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
    }
    setSalvando(false)
  }

  return (
    <section>
      <h2>Objetivo</h2>
      <form onSubmit={enviar} onChange={() => setAviso('')}>
        <label className="campo">
          O que você quer estudar e com qual objetivo?
          <textarea name="objetivo" rows={3} maxLength={2000} defaultValue={perfil?.objetivo} required />
        </label>

        <label className="campo">
          Quanto do tempo deve ir para prática?
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={pratica}
            onChange={(e) => setPratica(Number(e.target.value))}
            aria-valuetext={`${pratica}% prática, ${100 - pratica}% teoria`}
          />
          <small>{pratica}% prática e {100 - pratica}% teoria</small>
        </label>

        <Campo
          rotulo="Existe algum prazo?"
          dica="Opcional: prova, entrega ou candidatura."
          name="prazoDescricao"
          maxLength={150}
          defaultValue={perfil?.prazoDescricao ?? ''}
        />
        <Campo rotulo="Data do prazo" name="prazoData" type="date" defaultValue={perfil?.prazoData ?? ''} />

        <p role="alert" className="erro">{erro}</p>
        <p role="status">{aviso}</p>
        <button disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar respostas'}</button>
      </form>
    </section>
  )
}
