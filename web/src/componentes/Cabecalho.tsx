import { useState } from 'react'
import { NavLink } from 'react-router'
import { sair } from '../api/auth'
import { ErroApi } from '../api/cliente'

export function Cabecalho({ aoSair }: { aoSair: () => void }) {
  const [erro, setErro] = useState('')

  async function encerrar() {
    try {
      await sair()
      aoSair()
    } catch (e) {
      // 401 quer dizer que o login já tinha vencido, e o App já cuidou disso.
      if (!(e instanceof ErroApi && e.status === 401)) {
        setErro('Não foi possível sair. Tente de novo.')
      }
    }
  }

  return (
    <header className="cabecalho">
      <nav aria-label="Principal">
        <NavLink to="/" end>Início</NavLink>
        <NavLink to="/materias">Matérias</NavLink>
        <NavLink to="/metas">Metas</NavLink>
        <NavLink to="/configuracao">Respostas</NavLink>
      </nav>
      <button className="secundario" onClick={encerrar}>Sair</button>
      <p role="alert" className="erro">{erro}</p>
    </header>
  )
}
