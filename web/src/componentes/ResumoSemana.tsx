import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import type { Sessao } from '../api/sessoes'
import { DIAS, diaEMes, hojeEmBrasilia, paraLocal, somarDias } from '../datas'
import '../estilos/destaques.css'
import { duracao } from '../horas'

type PropsDias = { inicio: string; sessoes: Sessao[]; escolhido: string; aoEscolher: (dia: string) => void }

// Os sete dias da semana, com os estudados preenchidos. Clicar em um dia mostra os detalhes dele.
export function DiasDaSemana({ inicio, sessoes, escolhido, aoEscolher }: PropsDias) {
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
              <Text type="supporting" color={dia === hoje ? 'accent' : 'secondary'} weight={dia === hoje ? 'semibold' : 'normal'}>
                {dia === hoje ? 'Hoje' : nome.slice(0, 3)}
              </Text>
              <span className="dia" data-estudado={minutos > 0}>{Number(dia.slice(8))}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

const COMPRIMENTO = Math.PI * 100 // do meio círculo de raio 100

// Meio círculo que se enche conforme o progresso: o traço tem o tamanho da parte feita.
export function Arco({ feito, total, children }: { feito: number; total: number; children: ReactNode }) {
  const parte = total > 0 ? Math.min(1, feito / total) : 0
  const curva = 'M 10 110 A 100 100 0 0 1 210 110'
  return (
    <div className="arco">
      <svg viewBox="0 0 220 120" aria-hidden>
        <path className="arco-fundo" d={curva} />
        {parte > 0 && <path className="arco-feito" d={curva} strokeDasharray={`${parte * COMPRIMENTO} 400`} />}
      </svg>
      <div className="arco-texto">{children}</div>
    </div>
  )
}
