import type { Perfil } from '../api/perfil'
import { FormularioHorarios } from '../componentes/FormularioHorarios'
import { FormularioPerfil } from '../componentes/FormularioPerfil'
import { Pagina } from '../componentes/Pagina'

type Props = { perfil: Perfil | null; aoSalvar: (perfil: Perfil) => void }

export function Configuracao({ perfil, aoSalvar }: Props) {
  return (
    <Pagina titulo="Suas respostas" descricao="O agente usa estas respostas para montar seu plano." largura={640}>
      <FormularioPerfil perfil={perfil} aoSalvar={aoSalvar} />
      <FormularioHorarios />
    </Pagina>
  )
}
