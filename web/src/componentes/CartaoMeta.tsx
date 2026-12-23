import { useState } from 'react'
import type { TipoAtividade } from '../api/materias'
import * as api from '../api/metas'
import { nomeDoDia } from '../datas'
import { duracao, paraTexto } from '../horas'
import { EditorBlocos } from './EditorBlocos'
import { FormularioMeta } from './FormularioMeta'

type Props = {
  meta: api.Meta
  semanaInicio: string
  // Faz a chamada, recarrega a semana e devolve true se deu certo.
  executar: (acao: () => Promise<unknown>) => Promise<boolean>
}

export function CartaoMeta({ meta, semanaInicio, executar }: Props) {
  const [aberto, setAberto] = useState<'meta' | 'horarios' | null>(null)

  function distribuido(tipo: TipoAtividade) {
    return meta.blocos
      .filter((bloco) => bloco.tipo === tipo)
      .reduce((soma, bloco) => soma + bloco.fimMinuto - bloco.inicioMinuto, 0)
  }

  async function salvarMinutos(minutos: api.Minutos) {
    const salvou = await executar(() => api.atualizarMeta(meta.id, minutos))
    if (salvou) setAberto(null)
    return salvou
  }

  function excluir() {
    if (window.confirm(`Excluir a meta de "${meta.materia}" e os horários dela?`)) {
      void executar(() => api.excluirMeta(meta.id))
    }
  }

  return (
    <li className="cartao">
      <h2>{meta.materia}</h2>
      <p>
        Teoria: {duracao(distribuido('TEORIA'))} de {duracao(meta.minutosTeoria)} com horário marcado
        <br />
        Prática: {duracao(distribuido('PRATICA'))} de {duracao(meta.minutosPratica)} com horário marcado
      </p>

      <ul className="lista">
        {meta.blocos.map((bloco) => (
          <li key={bloco.id}>
            {nomeDoDia(bloco.data)}, {paraTexto(bloco.inicioMinuto)} às {paraTexto(bloco.fimMinuto)}{' '}
            <span className="falta">{bloco.tipo === 'TEORIA' ? 'Teoria' : 'Prática'}</span>
          </li>
        ))}
      </ul>

      {aberto === 'meta' && (
        <FormularioMeta minutos={meta} aoSalvar={salvarMinutos} aoCancelar={() => setAberto(null)} />
      )}
      {aberto === 'horarios' && (
        <EditorBlocos
          meta={meta}
          semanaInicio={semanaInicio}
          aoSalvar={(blocos) => executar(() => api.salvarBlocos(meta.id, blocos))}
          aoFechar={() => setAberto(null)}
        />
      )}
      {aberto === null && (
        <div className="horario">
          <button className="secundario" aria-label={`Distribuir ${meta.materia} nos horários`} onClick={() => setAberto('horarios')}>
            Distribuir nos horários
          </button>
          <button className="secundario" aria-label={`Editar meta de ${meta.materia}`} onClick={() => setAberto('meta')}>
            Editar
          </button>
          <button className="secundario" aria-label={`Excluir meta de ${meta.materia}`} onClick={excluir}>
            Excluir
          </button>
        </div>
      )}
    </li>
  )
}
