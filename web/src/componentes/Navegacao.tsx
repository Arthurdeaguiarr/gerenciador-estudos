import { Link, useLocation } from 'react-router'
import { AudioLines, ChartColumn, CircleUser, House, MessageSquare, Plus, SlidersHorizontal, Target } from 'lucide-react'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import type { Conversas } from '../useConversas'
import '../estilos/menu.css'
import { NOME_DO_APP } from './Marca'

// "Plano" e "Progresso" têm duas abas cada, e cada aba tem o seu endereço.
const DESTINOS = [
  { rotulo: 'Início', rotas: ['/'], icone: House },
  { rotulo: 'Agente', rotas: ['/agente'], icone: MessageSquare },
  { rotulo: 'Plano', rotas: ['/metas', '/materias'], icone: Target },
  { rotulo: 'Progresso', rotas: ['/dashboard', '/sessoes'], icone: ChartColumn },
]

export function BarraDeBaixo() {
  const { pathname } = useLocation()
  return (
    <nav className="menu-baixo some-no-foco" aria-label="Principal">
      {DESTINOS.map(({ rotulo, rotas, icone: Icone }) => (
        <Link key={rotulo} to={rotas[0]!} aria-current={rotas.includes(pathname) ? 'page' : undefined}>
          <Icone size={20} aria-hidden />
          {rotulo}
        </Link>
      ))}
    </nav>
  )
}

type Props = {
  nome: string
  conversas: Conversas
  comDestinos: boolean // no celular eles já estão na barra de baixo
  aoAbrirConversa: (id?: string) => void // sem id = uma conversa nova
}

// Fica fixo no computador e abre pelo botão do topo no celular.
export function MenuLateral({ nome, conversas, comDestinos, aoAbrirConversa }: Props) {
  const { pathname } = useLocation()
  return (
    <SideNav
      className="menu-lateral some-no-foco"
      header={<SideNavHeading icon={<AudioLines size={20} aria-hidden />} heading={NOME_DO_APP} headingHref="/" />}
      footer={
        <SideNavSection title="Perfil" isHeaderHidden>
          <SideNavItem label="Respostas" icon={SlidersHorizontal} href="/configuracao" isSelected={pathname === '/configuracao'} />
          <SideNavItem label={nome} icon={CircleUser} href="/conta" isSelected={pathname === '/conta'} />
        </SideNavSection>
      }
    >
      {comDestinos && (
        <SideNavSection title="Principal" isHeaderHidden>
          {DESTINOS.map(({ rotulo, rotas, icone }) => (
            <SideNavItem key={rotulo} label={rotulo} icon={icone} href={rotas[0]} isSelected={rotas.includes(pathname)} />
          ))}
        </SideNavSection>
      )}
      <SideNavSection
        title="Conversas recentes"
        endContent={
          <IconButton size="sm" variant="ghost" icon={<Icon icon={Plus} />} label="Nova conversa" onClick={() => aoAbrirConversa()} />
        }
      >
        {conversas.lista.map((conversa) => (
          <SideNavItem
            key={conversa.id}
            label={conversa.mensagens[0]!.texto}
            isSelected={pathname === '/agente' && conversa.id === conversas.atualId}
            onClick={() => aoAbrirConversa(conversa.id)}
          />
        ))}
      </SideNavSection>
    </SideNav>
  )
}
