import { Text } from '@astryxdesign/core/Text'
import { Tooltip } from '@astryxdesign/core/Tooltip'
import type { DiaEstudado, ResumoMateria, ResumoSemana } from '../api/dashboard'
import { DIAS, diaEMes, hojeEmBrasilia, somarDias } from '../datas'
import '../estilos/graficos.css'
import { duracao } from '../horas'

export function Legenda({ comPlanejado }: { comPlanejado: boolean }) {
  return (
    <div className="grafico legenda">
      <span><i className="cor-pratica" /><Text type="supporting">Prática</Text></span>
      <span><i className="cor-teoria" /><Text type="supporting">Teoria</Text></span>
      {comPlanejado && <span><i className="traco" /><Text type="supporting">Planejado</Text></span>}
    </div>
  )
}

// O maior valor da escala e o passo entre as linhas, em minutos redondos.
function escala(maximo: number) {
  const passo = [15, 30, 60, 120, 300, 600, 1200].find((p) => maximo <= p * 4) ?? 2400
  return { passo, topo: Math.max(passo, Math.ceil(maximo / passo) * passo) }
}

// Uma coluna por semana: prática e teoria empilhadas, e um traço no planejado.
export function ColunasPorSemana({ semanas }: { semanas: ResumoSemana[] }) {
  const maximo = Math.max(...semanas.map((s) => Math.max(s.minutosTeoria + s.minutosPratica, s.minutosPlanejados)))
  const { passo, topo } = escala(maximo)
  const linhas = Array.from({ length: topo / passo + 1 }, (_, i) => i * passo)
  const altura = (minutos: number) => `${(minutos / topo) * 100}%`
  // Com muitas semanas, só algumas datas cabem. A semana atual sempre aparece.
  const pulo = Math.ceil(semanas.length / 6)

  return (
    <div className="grafico colunas">
      <div className="colunas-escala" aria-hidden>
        {linhas.map((minutos) => (
          <span key={minutos} style={{ bottom: altura(minutos) }}>
            <Text type="supporting" hasTabularNumbers>{minutos === 0 ? '0' : duracao(minutos)}</Text>
          </span>
        ))}
      </div>
      <div className="colunas-area">
        {linhas.map((minutos) => (
          <div key={minutos} className="colunas-linha" style={{ bottom: altura(minutos) }} />
        ))}
        <div className="colunas-semanas">
          {semanas.map((semana) => {
            const texto = descrever(semana)
            return (
              <Tooltip key={semana.inicio} content={texto}>
                <div className="coluna" role="img" tabIndex={0} aria-label={texto}>
                  {semana.minutosTeoria > 0 && <i className="cor-teoria" style={{ height: altura(semana.minutosTeoria) }} />}
                  {semana.minutosPratica > 0 && <i className="cor-pratica" style={{ height: altura(semana.minutosPratica) }} />}
                  {semana.minutosPlanejados > 0 && <b style={{ bottom: altura(semana.minutosPlanejados) }} />}
                </div>
              </Tooltip>
            )
          })}
        </div>
      </div>
      <div className="colunas-datas" aria-hidden>
        {semanas.map((semana, i) => (
          <span key={semana.inicio}>
            {(semanas.length - 1 - i) % pulo === 0 && (
              <Text type="supporting" hasTabularNumbers>{diaEMes(semana.inicio)}</Text>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

function descrever(semana: ResumoSemana) {
  const total = semana.minutosTeoria + semana.minutosPratica
  const planejado = semana.minutosPlanejados > 0 ? ` Planejado: ${duracao(semana.minutosPlanejados)}.` : ''
  return `Semana de ${diaEMes(semana.inicio)}: ${duracao(total)}. Prática: ${duracao(semana.minutosPratica)}. Teoria: ${duracao(semana.minutosTeoria)}.${planejado}`
}

// O comprimento é proporcional à matéria mais estudada.
export function BarraDaMateria({ materia, maximo }: { materia: ResumoMateria; maximo: number }) {
  const texto = `${materia.materia}. Prática: ${duracao(materia.minutosPratica)}. Teoria: ${duracao(materia.minutosTeoria)}.`
  const largura = (minutos: number) => `${(minutos / Math.max(maximo, 1)) * 100}%`
  return (
    <Tooltip content={texto}>
      <div className="grafico barra" role="img" tabIndex={0} aria-label={texto}>
        {materia.minutosPratica > 0 && <i className="cor-pratica" style={{ width: largura(materia.minutosPratica) }} />}
        {materia.minutosTeoria > 0 && <i className="cor-teoria" style={{ width: largura(materia.minutosTeoria) }} />}
      </div>
    </Tooltip>
  )
}

// De 0 (nada) a 4 (duas horas ou mais).
function nivel(minutos: number) {
  return [1, 30, 60, 120].filter((limite) => minutos >= limite).length
}

// Um quadrado por dia: as colunas são semanas e as linhas, os dias de domingo a sábado.
export function Constancia({ inicio, semanas, dias }: { inicio: string; semanas: number; dias: DiaEstudado[] }) {
  const hoje = hojeEmBrasilia()
  const minutosPorDia = new Map(dias.map((dia) => [dia.data, dia.minutos]))
  const datas = Array.from({ length: semanas * 7 }, (_, i) => somarDias(inicio, i))

  return (
    <div className="constancia">
      <div className="constancia-nomes" aria-hidden>
        {DIAS.map((nome) => <Text key={nome} type="supporting">{nome.slice(0, 3)}</Text>)}
      </div>
      <div className="constancia-dias" role="img" aria-label={`Você estudou em ${dias.length} dias do período.`}>
        {datas.map((data) => {
          const minutos = minutosPorDia.get(data) ?? 0
          return (
            <i
              key={data} data-nivel={nivel(minutos)} data-futuro={data > hoje}
              title={`${diaEMes(data)}: ${minutos > 0 ? duracao(minutos) : 'sem estudo'}`}
            />
          )
        })}
      </div>
      <div className="constancia-legenda" aria-hidden>
        <Text type="supporting">Menos</Text>
        {[0, 1, 2, 3, 4].map((n) => <i key={n} data-nivel={n} />)}
        <Text type="supporting">Mais</Text>
      </div>
    </div>
  )
}
