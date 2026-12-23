import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Usuario } from '../api/auth'
import { buscarDisponibilidade } from '../api/disponibilidade'
import { listarMaterias } from '../api/materias'
import { buscarSemana } from '../api/metas'
import { concluirConfiguracao, type Perfil } from '../api/perfil'
import { hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'

type Props = { usuario: Usuario; perfil: Perfil | null; aoConcluir: (perfil: Perfil) => void }

export function PrimeirosPassos({ usuario, perfil, aoConcluir }: Props) {
  const [feito, setFeito] = useState<{ horarios: boolean; materias: boolean; metas: boolean }>()
  const [erro, setErro] = useState('')

  // O que falta vem dos dados salvos, então dá para parar e continuar outro dia.
  useEffect(() => {
    const semana = inicioDaSemana(hojeEmBrasilia())
    Promise.all([
      buscarDisponibilidade(),
      listarMaterias(),
      buscarSemana(semana),
      buscarSemana(somarDias(semana, 7)),
    ]).then(
      ([horarios, materias, atual, proxima]) =>
        setFeito({
          horarios: horarios.length > 0,
          materias: materias.some((materia) => !materia.arquivadaEm),
          metas: atual.metas.length + proxima.metas.length > 0,
        }),
      (e: Error) => setErro(e.message),
    )
  }, [])

  async function concluir() {
    setErro('')
    try {
      aoConcluir(await concluirConfiguracao())
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
    }
  }

  if (!feito) {
    return <main><p role={erro ? 'alert' : 'status'}>{erro || 'Carregando…'}</p></main>
  }

  const passos = [
    { texto: 'Conte seu objetivo', rota: '/configuracao', pronto: perfil !== null },
    { texto: 'Informe seus horários de estudo', rota: '/configuracao', pronto: feito.horarios },
    { texto: 'Adicione suas matérias', rota: '/materias', pronto: feito.materias },
    { texto: 'Crie as metas da semana', rota: '/metas', pronto: feito.metas },
  ]

  return (
    <main>
      <h1>Olá, {usuario.nome}</h1>
      <p>Quatro passos para montar seu plano de estudos:</p>
      <ol>
        {passos.map((passo) => (
          <li key={passo.texto}>
            <Link to={passo.rota}>{passo.texto}</Link>{' '}
            <span className="falta">{passo.pronto ? '✓ Pronto' : 'Falta fazer'}</span>
          </li>
        ))}
      </ol>
      <p role="alert" className="erro">{erro}</p>
      {passos.every((passo) => passo.pronto) && (
        <button onClick={concluir}>Concluir e abrir o painel</button>
      )}
    </main>
  )
}
