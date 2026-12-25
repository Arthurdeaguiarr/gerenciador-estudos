import { Text } from '@astryxdesign/core/Text'
import { Tooltip } from '@astryxdesign/core/Tooltip'
import type { DiaEstudado, ResumoMateria, ResumoSemana } from '../api/dashboard'
import { diaEMes, hojeEmBrasilia, somarDias } from '../datas'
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

// Uma coluna por semana: prática e teoria empilhadas, e um traço no planejado.
// Os valores aparecem ao passar o mouse, pelo teclado e em "Ver os números".
export function ColunasPorSemana({ semanas }: { semanas: ResumoSemana[] }) {
  const maximo = Math.max(1, ...semanas.map((s) => Math.max(s.minutosTeoria + s.minutosPratica, s.minutosPlanejados)))
  const altura = (minutos: number) => `${(minutos / maximo) * 100}%`

  return (
    <div className="grafico">
      <div className="colunas">
        {semanas.map((semana) => {
          const texto = descrever(semana)
          return (
            <Tooltip key={semana.inicio} content={texto}>
              <div className="coluna" role="img" tabIndex={0} aria-label={texto}>
                {semana.minutosTeoria > 0 && <i className="cor-teoria" style={{ height: altura(semana.minutosTeoria) }} />}
                {semana.minutosPratica > 0 && <i className="cor-pratica" style={{ height: altura(semana.minutosPratica) }} />}
                {semana.minutosTeoria + semana.minutosPratica === 0 && <i className="coluna-vazia" />}
                {semana.minutosPlanejados > 0 && <b style={{ bottom: altura(semana.minutosPlanejados) }} />}
              </div>
            </Tooltip>
          )
        })}
      </div>
      <div className="colunas-datas" aria-hidden>
        <Text type="supporting" hasTabularNumbers>{diaEMes(semanas[0]!.inicio)}</Text>
        <Text type="supporting">Esta semana</Text>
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
    <div className="constancia" role="img" aria-label={`Você estudou em ${dias.length} dias do período.`}>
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
  )
}
