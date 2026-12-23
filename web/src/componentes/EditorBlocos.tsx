import { useState, type FormEvent } from 'react'
import type { TipoAtividade } from '../api/materias'
import type { DadosBloco, Meta } from '../api/metas'
import { hojeEmBrasilia, nomeDoDia, somarDias } from '../datas'
import { fimParaMinutos, paraMinutos, paraTexto } from '../horas'

type Linha = { chave: string; data: string; inicio: string; fim: string; tipo: TipoAtividade }

type Props = {
  meta: Meta
  semanaInicio: string
  aoSalvar: (blocos: DadosBloco[]) => Promise<boolean>
  aoFechar: () => void
}

// Edita só os blocos futuros. Os que já começaram ficam como estão no servidor.
export function EditorBlocos({ meta, semanaInicio, aoSalvar, aoFechar }: Props) {
  const [salvando, setSalvando] = useState(false)
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    meta.blocos
      .filter((bloco) => bloco.futuro)
      .map((bloco) => ({
        chave: crypto.randomUUID(),
        data: bloco.data,
        inicio: paraTexto(bloco.inicioMinuto),
        fim: paraTexto(bloco.fimMinuto),
        tipo: bloco.tipo,
      })),
  )

  const hoje = hojeEmBrasilia()
  const dias = [0, 1, 2, 3, 4, 5, 6]
    .map((i) => somarDias(semanaInicio, i))
    .filter((dia) => dia >= hoje)

  function alterar(chave: string, mudanca: Partial<Linha>) {
    setLinhas(linhas.map((linha) => (linha.chave === chave ? { ...linha, ...mudanca } : linha)))
  }

  function adicionar() {
    const tipo = meta.minutosTeoria > 0 ? 'TEORIA' : 'PRATICA'
    setLinhas([...linhas, { chave: crypto.randomUUID(), data: dias[0]!, inicio: '', fim: '', tipo }])
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setSalvando(true)
    const salvou = await aoSalvar(
      linhas.map((linha) => ({
        data: linha.data,
        inicioMinuto: paraMinutos(linha.inicio),
        fimMinuto: fimParaMinutos(linha.fim),
        tipo: linha.tipo,
      })),
    )
    setSalvando(false)
    if (salvou) aoFechar()
  }

  return (
    <form onSubmit={enviar}>
      {linhas.map((linha, i) => (
        <div key={linha.chave} className="horario" role="group" aria-label={`Horário ${i + 1}`}>
          <select aria-label="Dia" value={linha.data} onChange={(e) => alterar(linha.chave, { data: e.target.value })}>
            {dias.map((dia) => <option key={dia} value={dia}>{nomeDoDia(dia)}</option>)}
          </select>
          <select
            aria-label="Tipo"
            value={linha.tipo}
            onChange={(e) => alterar(linha.chave, { tipo: e.target.value as TipoAtividade })}
          >
            <option value="TEORIA">Teoria</option>
            <option value="PRATICA">Prática</option>
          </select>
          <input type="time" aria-label="Início" value={linha.inicio} onChange={(e) => alterar(linha.chave, { inicio: e.target.value })} required />
          <span>às</span>
          <input type="time" aria-label="Fim" value={linha.fim} onChange={(e) => alterar(linha.chave, { fim: e.target.value })} required />
          <button
            type="button"
            className="secundario"
            aria-label={`Remover horário ${i + 1}`}
            onClick={() => setLinhas(linhas.filter((outra) => outra !== linha))}
          >
            Remover
          </button>
        </div>
      ))}
      <div className="horario">
        <button type="button" className="secundario" onClick={adicionar}>Adicionar horário</button>
        <button disabled={salvando}>Salvar horários</button>
        <button type="button" className="secundario" onClick={aoFechar}>Cancelar</button>
      </div>
    </form>
  )
}
