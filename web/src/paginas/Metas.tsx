import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { buscarDisponibilidade, type Horario } from '../api/disponibilidade'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/metas'
import type { Perfil } from '../api/perfil'
import { CartaoMeta } from '../componentes/CartaoMeta'
import { FormularioMeta } from '../componentes/FormularioMeta'
import { DIAS, diaEMes, hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'
import { duracao, paraTexto } from '../horas'

export function Metas({ perfil }: { perfil: Perfil | null }) {
  const semanaAtual = inicioDaSemana(hojeEmBrasilia())
  const [inicio, setInicio] = useState(semanaAtual)
  const [semana, setSemana] = useState<api.Semana>()
  const [materias, setMaterias] = useState<Materia[]>()
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [erro, setErro] = useState('')

  useEffect(() => {
    Promise.all([listarMaterias(), buscarDisponibilidade()]).then(
      ([listaMaterias, listaHorarios]) => {
        setMaterias(listaMaterias.filter((materia) => !materia.arquivadaEm))
        setHorarios(listaHorarios)
      },
      (e: Error) => setErro(e.message),
    )
  }, [])

  useEffect(() => {
    // Se a semana mudar antes da resposta chegar, a resposta antiga é ignorada.
    let atual = true
    api.buscarSemana(inicio).then(
      (resposta) => atual && setSemana(resposta),
      (e: Error) => atual && setErro(e.message),
    )
    return () => {
      atual = false
    }
  }, [inicio])

  async function executar(acao: () => Promise<unknown>) {
    setErro('')
    try {
      await acao()
      setSemana(await api.buscarSemana(inicio))
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      return false
    }
  }

  function trocarSemana(novoInicio: string) {
    if (novoInicio === inicio) return
    setErro('')
    setSemana(undefined)
    setInicio(novoInicio)
  }

  const opcoes = [
    { texto: 'Esta semana', inicio: semanaAtual },
    { texto: 'Próxima semana', inicio: somarDias(semanaAtual, 7) },
  ]

  return (
    <main>
      <h1>Metas</h1>
      <div className="semanas" role="group" aria-label="Semana">
        {opcoes.map((opcao) => (
          <button
            key={opcao.inicio}
            className="secundario"
            aria-pressed={opcao.inicio === inicio}
            onClick={() => trocarSemana(opcao.inicio)}
          >
            {opcao.texto} ({diaEMes(opcao.inicio)} a {diaEMes(somarDias(opcao.inicio, 6))})
          </button>
        ))}
      </div>

      <div role="alert" className="erro">{erro}</div>

      {semana && materias ? (
        <PlanoDaSemana {...{ semana, materias, horarios, perfil, executar }} />
      ) : (
        !erro && <p role="status">Carregando…</p>
      )}
    </main>
  )
}

type PropsPlano = {
  semana: api.Semana
  materias: Materia[]
  horarios: Horario[]
  perfil: Perfil | null
  executar: (acao: () => Promise<unknown>) => Promise<boolean>
}

function PlanoDaSemana({ semana, materias, horarios, perfil, executar }: PropsPlano) {
  const semMeta = materias.filter(
    (materia) => !semana.metas.some((meta) => meta.materiaId === materia.id),
  )
  const pratica = semana.metas.reduce((soma, meta) => soma + meta.minutosPratica, 0)
  const total = semana.metas.reduce((soma, meta) => soma + meta.minutosTeoria, pratica)

  return (
    <>
      {total > 0 && (
        <p>
          Total: {duracao(total)}, com {Math.round((pratica / total) * 100)}% de prática
          {perfil && ` (você quer ${perfil.percentualPratica}%)`}.
        </p>
      )}

      {horarios.length > 0 ? (
        <details>
          <summary>Seus horários de estudo</summary>
          <ul>
            {horarios.map((horario) => (
              <li key={`${horario.diaSemana}-${horario.inicioMinuto}`}>
                {DIAS[horario.diaSemana - 1]}, {paraTexto(horario.inicioMinuto)} às{' '}
                {paraTexto(horario.fimMinuto)}
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p><Link to="/configuracao">Informe seus horários</Link> para distribuir as metas.</p>
      )}

      <ul className="lista">
        {semana.metas.map((meta) => (
          <CartaoMeta key={meta.id} meta={meta} semanaInicio={semana.inicio} executar={executar} />
        ))}
      </ul>

      {semMeta.length > 0 && (
        <section>
          <h2>Nova meta</h2>
          <FormularioMeta
            materias={semMeta}
            aoSalvar={(minutos, materiaId) =>
              executar(() => api.criarMeta({ ...minutos, materiaId, semanaInicio: semana.inicio }))
            }
          />
        </section>
      )}
      {materias.length === 0 && (
        <p><Link to="/materias">Adicione uma matéria</Link> para criar a primeira meta.</p>
      )}
    </>
  )
}
