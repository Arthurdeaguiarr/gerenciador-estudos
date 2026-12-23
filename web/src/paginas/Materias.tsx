import { useEffect, useState } from 'react'
import { ErroApi } from '../api/cliente'
import * as api from '../api/materias'
import { CartaoMateria } from '../componentes/CartaoMateria'
import { FormularioMateria } from '../componentes/FormularioMateria'

// Compara como o banco: sem diferenciar maiúsculas nem acentos.
function mesmoNome(a: string, b: string) {
  return a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0
}

export function Materias() {
  const [materias, setMaterias] = useState<api.Materia[]>()
  const [erro, setErro] = useState('')
  const [paraDesarquivar, setParaDesarquivar] = useState<api.Materia>()

  useEffect(() => {
    api.listarMaterias().then(setMaterias, (e: Error) => setErro(e.message))
  }, [])

  async function executar(acao: () => Promise<unknown>) {
    setErro('')
    setParaDesarquivar(undefined)
    try {
      await acao()
      setMaterias(await api.listarMaterias())
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      return false
    }
  }

  function criar(nome: string) {
    return executar(async () => {
      try {
        await api.criarMateria(nome)
      } catch (e) {
        if (e instanceof ErroApi && e.codigo === 'MATERIA_ARQUIVADA') {
          setParaDesarquivar(materias?.find((m) => m.arquivadaEm && mesmoNome(m.nome, nome)))
        }
        throw e // executar() mostra a mensagem
      }
    })
  }

  function desarquivar(materia: api.Materia) {
    return executar(() => api.atualizarMateria(materia.id, { arquivada: false }))
  }

  const ativas = materias?.filter((materia) => !materia.arquivadaEm) ?? []
  const arquivadas = materias?.filter((materia) => materia.arquivadaEm) ?? []

  return (
    <main>
      <h1>Matérias</h1>
      <FormularioMateria rotulo="Nova matéria ou curso" textoBotao="Adicionar" aoSalvar={criar} />

      <div role="alert" className="erro">{erro}</div>
      {paraDesarquivar && (
        <button onClick={() => desarquivar(paraDesarquivar)}>
          Desarquivar {paraDesarquivar.nome}
        </button>
      )}

      {!materias && !erro && <p role="status">Carregando…</p>}
      {materias && ativas.length === 0 && <p>Adicione a primeira matéria que você está estudando.</p>}

      <ul className="lista">
        {ativas.map((materia) => (
          <CartaoMateria key={materia.id} materia={materia} executar={executar} />
        ))}
      </ul>

      {arquivadas.length > 0 && (
        <details>
          <summary>Arquivadas ({arquivadas.length})</summary>
          <ul className="lista">
            {arquivadas.map((materia) => (
              <li key={materia.id} className="item">
                <span>{materia.nome}</span>
                <button
                  className="secundario"
                  aria-label={`Desarquivar ${materia.nome}`}
                  onClick={() => desarquivar(materia)}
                >
                  Desarquivar
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  )
}
