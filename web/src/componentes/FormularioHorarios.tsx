import { useEffect, useState, type FormEvent } from 'react'
import { buscarDisponibilidade, salvarDisponibilidade, type Horario } from '../api/disponibilidade'
import { DIAS } from '../datas'
import { fimParaMinutos, paraMinutos, paraTexto } from '../horas'

// Na tela, os horários ficam como texto, do jeito que o campo de hora usa.
// A chave só serve para o React saber qual linha é qual.
type Linha = { chave: string; diaSemana: number; inicio: string; fim: string }

function paraLinha(horario: Horario): Linha {
  return {
    chave: crypto.randomUUID(),
    diaSemana: horario.diaSemana,
    inicio: paraTexto(horario.inicioMinuto),
    fim: paraTexto(horario.fimMinuto),
  }
}

function paraHorario(linha: Linha): Horario {
  return {
    diaSemana: linha.diaSemana,
    inicioMinuto: paraMinutos(linha.inicio),
    fimMinuto: fimParaMinutos(linha.fim),
  }
}

export function FormularioHorarios() {
  const [linhas, setLinhas] = useState<Linha[]>()
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    buscarDisponibilidade().then(
      (horarios) => setLinhas(horarios.map(paraLinha)),
      (e: Error) => setErro(e.message),
    )
  }, [])

  if (!linhas) {
    return <p role={erro ? 'alert' : 'status'}>{erro || 'Carregando…'}</p>
  }

  function mudar(novas: Linha[]) {
    setLinhas(novas)
    setAviso('')
  }

  function alterar(chave: string, campo: 'inicio' | 'fim', valor: string) {
    mudar(linhas!.map((linha) => (linha.chave === chave ? { ...linha, [campo]: valor } : linha)))
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setErro('')
    setAviso('')
    setSalvando(true)
    try {
      const salvos = await salvarDisponibilidade(linhas!.map(paraHorario))
      setLinhas(salvos.map(paraLinha))
      setAviso('Horários salvos.')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
    }
    setSalvando(false)
  }

  return (
    <section>
      <h2>Horários de estudo</h2>
      <p>Informe quando você pode estudar. Estes horários se repetem toda semana.</p>

      <form onSubmit={salvar}>
        {DIAS.map((nome, i) => {
          const diaSemana = i + 1
          return (
            <fieldset key={nome} disabled={salvando}>
              <legend>{nome}</legend>
              {linhas
                .filter((linha) => linha.diaSemana === diaSemana)
                .map((linha) => (
                  <div key={linha.chave} className="horario">
                    <input
                      type="time"
                      aria-label={`${nome}, início`}
                      value={linha.inicio}
                      onChange={(e) => alterar(linha.chave, 'inicio', e.target.value)}
                      required
                    />
                    <span>às</span>
                    <input
                      type="time"
                      aria-label={`${nome}, fim`}
                      value={linha.fim}
                      onChange={(e) => alterar(linha.chave, 'fim', e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="secundario"
                      aria-label={`Remover ${nome}, ${linha.inicio} às ${linha.fim}`}
                      onClick={() => mudar(linhas.filter((outra) => outra !== linha))}
                    >
                      Remover
                    </button>
                  </div>
                ))}
              <button
                type="button"
                className="secundario"
                aria-label={`Adicionar horário: ${nome}`}
                onClick={() =>
                  mudar([...linhas, { chave: crypto.randomUUID(), diaSemana, inicio: '', fim: '' }])
                }
              >
                Adicionar horário
              </button>
            </fieldset>
          )
        })}

        <p role="alert" className="erro">{erro}</p>
        <p role="status">{aviso}</p>
        <button disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar horários'}</button>
      </form>
    </section>
  )
}
