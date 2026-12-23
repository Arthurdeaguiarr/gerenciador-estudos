import { Link } from 'react-router'
import type { Usuario } from '../api/auth'

// Provisória: o planejado e o realizado da semana entram na parte 3 do passo 4.
export function Painel({ usuario }: { usuario: Usuario }) {
  return (
    <main>
      <h1>Olá, {usuario.nome}</h1>
      <p>
        Seu plano está pronto. Veja as <Link to="/metas">metas da semana</Link>.
      </p>
    </main>
  )
}
