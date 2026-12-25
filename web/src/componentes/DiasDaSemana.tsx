import { Text } from '@astryxdesign/core/Text'
import type { Sessao } from '../api/sessoes'
import { DIAS, diaEMes, hojeEmBrasilia, paraLocal, somarDias } from '../datas'
import '../estilos/destaques.css'
import { duracao } from '../horas'

type Props = { inicio: string; sessoes: Sessao[]; escolhido: string; aoEscolher: (dia: string) => void }

// Os sete dias da semana, com os estudados preenchidos. Clicar em um dia mostra os detalhes dele.
export function DiasDaSemana({ inicio, sessoes, escolhido, aoEscolher }: Props) {
  const hoje = hojeEmBrasilia()
  return (
    <ol className="dias" aria-label="Dias da semana">
      {DIAS.map((nome, i) => {
        const dia = somarDias(inicio, i)
        const minutos = sessoes
          .filter((sessao) => paraLocal(sessao.inicio).startsWith(dia))
          .reduce((soma, sessao) => soma + (sessao.minutos ?? 0), 0)
        const estudo = minutos > 0 ? `${duracao(minutos)} de estudo` : 'sem estudo'
        return (
          <li key={dia}>
            <button
              type="button" aria-pressed={dia === escolhido} onClick={() => aoEscolher(dia)}
              aria-label={`${dia === hoje ? 'Hoje' : nome}, ${diaEMes(dia)}: ${estudo}`}
            >
              <Text type="supporting">{dia === hoje ? 'Hoje' : nome.slice(0, 3)}</Text>
              <span className="dia" data-estudado={minutos > 0}>{Number(dia.slice(8))}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
