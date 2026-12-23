import { emBrasilia, inicioDaSemana, somarDias } from './datas.js'
import { alcancou, duracaoEmMinutos, somarPorMateria, type SessaoFeita } from './progresso.js'

type Sessao = SessaoFeita & { materia: string }
type Meta = {
  semanaInicio: string
  materiaId: number
  materia: string
  minutosTeoria: number
  minutosPratica: number
}

const NADA = { teoria: 0, pratica: 0 }

// Uma linha por semana, da mais antiga para a mais nova. As vazias aparecem com zero.
export function resumirSemanas(sessoes: Sessao[], metas: Meta[], inicio: string, quantas: number) {
  const comDia = sessoes.map((sessao) => ({ ...sessao, dia: emBrasilia(sessao.inicio).data }))

  return Array.from({ length: quantas }, (_, i) => somarDias(inicio, 7 * i)).map((semana) => {
    const feitas = comDia.filter((sessao) => inicioDaSemana(sessao.dia) === semana)
    const planejadas = metas.filter((meta) => meta.semanaInicio === semana)
    const realizado = somarPorMateria(feitas)
    const totais = [...realizado.values()]
    return {
      inicio: semana,
      minutosTeoria: totais.reduce((soma, total) => soma + total.teoria, 0),
      minutosPratica: totais.reduce((soma, total) => soma + total.pratica, 0),
      minutosPlanejados: planejadas.reduce((soma, m) => soma + m.minutosTeoria + m.minutosPratica, 0),
      diasEstudados: new Set(feitas.map((sessao) => sessao.dia)).size,
      metas: planejadas.length,
      alcancadas: planejadas.filter((m) => alcancou(m, realizado.get(m.materiaId) ?? NADA)).length,
    }
  })
}

// O tempo de cada dia em que houve estudo, em ordem. Dias sem estudo não aparecem.
export function resumirDias(sessoes: SessaoFeita[]) {
  const totais = new Map<string, number>()
  for (const sessao of sessoes) {
    const dia = emBrasilia(sessao.inicio).data
    totais.set(dia, (totais.get(dia) ?? 0) + duracaoEmMinutos(sessao))
  }
  return [...totais]
    .map(([data, minutos]) => ({ data, minutos }))
    .sort((a, b) => a.data.localeCompare(b.data))
}

// Uma linha por matéria, da mais estudada para a menos estudada.
export function resumirMaterias(sessoes: Sessao[], metas: Meta[]) {
  const nomes = new Map([...metas, ...sessoes].map((item) => [item.materiaId, item.materia]))
  const realizado = somarPorMateria(sessoes)

  return [...nomes]
    .map(([materiaId, materia]) => {
      const { teoria, pratica } = realizado.get(materiaId) ?? NADA
      const daMateria = metas.filter((meta) => meta.materiaId === materiaId)
      const alcancadas = daMateria.filter((meta) => {
        const daSemana = sessoes.filter(
          (s) => s.materiaId === materiaId && inicioDaSemana(emBrasilia(s.inicio).data) === meta.semanaInicio,
        )
        return alcancou(meta, somarPorMateria(daSemana).get(materiaId) ?? NADA)
      })
      return {
        materiaId,
        materia,
        minutosTeoria: teoria,
        minutosPratica: pratica,
        metas: daMateria.length,
        alcancadas: alcancadas.length,
      }
    })
    .sort((a, b) => b.minutosTeoria + b.minutosPratica - (a.minutosTeoria + a.minutosPratica))
}
