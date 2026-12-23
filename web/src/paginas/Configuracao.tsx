import type { Perfil } from '../api/perfil'
import { FormularioHorarios } from '../componentes/FormularioHorarios'
import { FormularioPerfil } from '../componentes/FormularioPerfil'

type Props = { perfil: Perfil | null; aoSalvar: (perfil: Perfil) => void }

export function Configuracao({ perfil, aoSalvar }: Props) {
  return (
    <main>
      <h1>Suas respostas</h1>
      <FormularioPerfil perfil={perfil} aoSalvar={aoSalvar} />
      <FormularioHorarios />
    </main>
  )
}
