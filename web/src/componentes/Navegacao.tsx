import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { BookOpen, CalendarDays, ChartColumn, CircleUser, Ellipsis, LogOut, MessageSquareText, SlidersHorizontal, Target, Timer } from 'lucide-react'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { sair } from '../api/auth'
import { ErroApi } from '../api/cliente'
import '../estilos/menu.css'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { Marca } from './Marca'

const PRINCIPAIS = [
  { rotulo: 'Início', rota: '/', icone: CalendarDays },
  { rotulo: 'Dashboard', rota: '/dashboard', icone: ChartColumn },
  { rotulo: 'Sessões', rota: '/sessoes', icone: Timer },
  { rotulo: 'Metas', rota: '/metas', icone: Target },
  { rotulo: 'Agente', rota: '/agente', icone: MessageSquareText },
]
const MATERIAS = { rotulo: 'Matérias', rota: '/materias', icone: BookOpen }
const AJUSTES = [
  { rotulo: 'Respostas', rota: '/configuracao', icone: SlidersHorizontal },
  { rotulo: 'Conta', rota: '/conta', icone: CircleUser },
]

// Uma barra flutuante: no topo no computador, embaixo no celular.
export function Navegacao({ aoSair }: { aoSair: () => void }) {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const { erro, enviando, enviar } = useEnvio()
  const temEspaco = useMediaQuery('(min-width: 900px)') // o mesmo limite do menu.css

  // No celular não cabem seis itens com nome, então "Matérias" vai para o "Mais".
  const visiveis = temEspaco ? [...PRINCIPAIS, MATERIAS] : PRINCIPAIS
  const noMais = temEspaco ? AJUSTES : [MATERIAS, ...AJUSTES]

  async function encerrar() {
    try {
      await sair()
    } catch (e) {
      // 401 quer dizer que o login já tinha vencido: para o usuário, dá no mesmo.
      if (!(e instanceof ErroApi && e.status === 401)) {
        throw new Error('Não foi possível sair. Tente de novo.')
      }
    }
    aoSair()
  }

  return (
    <>
      <nav className="menu" aria-label="Principal">
        <Link to="/" className="menu-marca"><Marca /></Link>
        {visiveis.map(({ rotulo, rota, icone: Icone }) => (
          <NavLink key={rota} to={rota} end className="menu-item">
            <Icone size={18} aria-hidden />
            {rotulo}
          </NavLink>
        ))}
        <DropdownMenu
          placement={temEspaco ? 'below' : 'above'}
          alignment="end"
          renderTrigger={(props) => (
            <button
              {...props}
              type="button"
              className="menu-item"
              disabled={enviando}
              data-atual={noMais.some((item) => item.rota === pathname)}
            >
              <Ellipsis size={18} aria-hidden />
              Mais
            </button>
          )}
          items={[
            ...noMais.map((item) => ({
              label: item.rotulo,
              icon: item.icone,
              onClick: () => void navegar(item.rota),
            })),
            { type: 'divider' as const },
            { label: 'Sair', icon: LogOut, onClick: () => void enviar(encerrar) },
          ]}
        />
      </nav>
      {erro && <div className="menu-erro"><Aviso tipo="error" texto={erro} /></div>}
    </>
  )
}
