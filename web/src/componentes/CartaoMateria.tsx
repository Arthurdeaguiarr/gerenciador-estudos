import { useState } from 'react'
import * as api from '../api/materias'
import { FormularioAtividade } from './FormularioAtividade'
import { FormularioMateria } from './FormularioMateria'

type Props = {
  materia: api.Materia
  // Faz a chamada, recarrega a lista e devolve true se deu certo.
  executar: (acao: () => Promise<unknown>) => Promise<boolean>
}

export function CartaoMateria({ materia, executar }: Props) {
  const [renomeando, setRenomeando] = useState(false)
  // O id da atividade em edição, 'nova' ao criar, ou null com tudo fechado.
  const [editando, setEditando] = useState<number | 'nova' | null>(null)

  async function renomear(nome: string) {
    const salvou = await executar(() => api.atualizarMateria(materia.id, { nome }))
    if (salvou) setRenomeando(false)
    return salvou
  }

  function excluir(atividade: api.Atividade) {
    if (window.confirm(`Excluir a atividade "${atividade.nome}"?`)) {
      void executar(() => api.excluirAtividade(atividade.id))
    }
  }

  return (
    <li className="cartao">
      {renomeando ? (
        <FormularioMateria
          rotulo="Nome da matéria"
          textoBotao="Salvar"
          nomeInicial={materia.nome}
          aoSalvar={renomear}
          aoCancelar={() => setRenomeando(false)}
        />
      ) : (
        <div className="item">
          <h2>{materia.nome}</h2>
          <button className="secundario" aria-label={`Renomear ${materia.nome}`} onClick={() => setRenomeando(true)}>
            Renomear
          </button>
          <button
            className="secundario"
            aria-label={`Arquivar ${materia.nome}`}
            onClick={() => executar(() => api.atualizarMateria(materia.id, { arquivada: true }))}
          >
            Arquivar
          </button>
        </div>
      )}

      <ul className="lista">
        {materia.atividades.map((atividade) => (
          <li key={atividade.id}>
            {editando === atividade.id ? (
              <FormularioAtividade
                atividade={atividade}
                aoSalvar={(dados) => executar(() => api.atualizarAtividade(atividade.id, dados))}
                aoCancelar={() => setEditando(null)}
              />
            ) : (
              <div className="item">
                <span>
                  {atividade.nome} <small>{atividade.tipo === 'TEORIA' ? 'Teoria' : 'Prática'}</small>
                </span>
                <button className="secundario" aria-label={`Editar ${atividade.nome}`} onClick={() => setEditando(atividade.id)}>
                  Editar
                </button>
                <button className="secundario" aria-label={`Excluir ${atividade.nome}`} onClick={() => excluir(atividade)}>
                  Excluir
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {editando === 'nova' ? (
        <FormularioAtividade
          aoSalvar={(dados) => executar(() => api.criarAtividade(materia.id, dados))}
          aoCancelar={() => setEditando(null)}
        />
      ) : (
        <button className="secundario" aria-label={`Adicionar atividade em ${materia.nome}`} onClick={() => setEditando('nova')}>
          Adicionar atividade
        </button>
      )}
    </li>
  )
}
