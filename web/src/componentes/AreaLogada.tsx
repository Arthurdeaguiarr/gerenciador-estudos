import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { Menu, MessageSquare } from 'lucide-react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Drawer } from '@astryxdesign/core/Drawer'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import type { Usuario } from '../api/auth'
import { buscarPerfil, type Perfil } from '../api/perfil'
import { Painel } from '../paginas/Painel'
import { PrimeirosPassos } from '../paginas/PrimeirosPassos'
import { useConversas } from '../useConversas'
import { NOME_DO_APP } from './Marca'
import { BarraDeBaixo, MenuLateral } from './Navegacao'
import { Carregando } from './Pagina'

// Estas páginas só são baixadas quando abertas, para o app abrir mais rápido.
const Agente = lazy(() => import('../paginas/Agente').then((m) => ({ default: m.Agente })))
const Configuracao = lazy(() => import('../paginas/Configuracao').then((m) => ({ default: m.Configuracao })))
const Conta = lazy(() => import('../paginas/Conta').then((m) => ({ default: m.Conta })))
const Dashboard = lazy(() => import('../paginas/Dashboard').then((m) => ({ default: m.Dashboard })))
const Materias = lazy(() => import('../paginas/Materias').then((m) => ({ default: m.Materias })))
const Metas = lazy(() => import('../paginas/Metas').then((m) => ({ default: m.Metas })))
const Sessoes = lazy(() => import('../paginas/Sessoes').then((m) => ({ default: m.Sessoes })))

const COM_ATALHO = ['/metas', '/materias', '/dashboard', '/sessoes']

type Props = { usuario: Usuario; aoAtualizar: (usuario: Usuario) => void; aoSair: () => void }

export function AreaLogada({ usuario, aoAtualizar, aoSair }: Props) {
  // undefined = carregando; null = ainda não respondeu às perguntas.
  const [perfil, setPerfil] = useState<Perfil | null>()
  const [erro, setErro] = useState('')
  const [menuAberto, setMenuAberto] = useState(false)
  const conversas = useConversas(usuario.id)
  const temEspaco = useMediaQuery('(min-width: 900px)') // o mesmo limite do menu.css
  const { pathname } = useLocation()
  const navegar = useNavigate()

  useEffect(() => {
    buscarPerfil().then(setPerfil, (e: Error) => setErro(e.message))
  }, [])

  // Escolher uma página no menu do celular fecha o menu.
  useEffect(() => setMenuAberto(false), [pathname])

  if (perfil === undefined) {
    return <AppShell contentPadding={4} variant="wash"><Carregando erro={erro} /></AppShell>
  }

  function abrirConversa(id?: string) {
    setMenuAberto(false)
    conversas.abrir(id)
    void navegar('/agente')
  }

  // Um pedido feito em outra página começa uma conversa nova. Com "enviar", já vai para o
  // agente; sem, fica no campo para o usuário revisar.
  function conversar(texto: string, enviar: boolean) {
    conversas.abrir()
    void navegar('/agente', { state: { texto, enviar } })
  }

  // As conversas ficam no navegador: quem sai não as deixa para a próxima pessoa.
  function sairDaConta() {
    conversas.apagarTudo()
    aoSair()
  }

  // O painel só aparece depois de concluir a configuração inicial.
  const inicio = perfil?.configurado ? (
    <Painel usuario={usuario} aoConversar={conversar} />
  ) : (
    <PrimeirosPassos usuario={usuario} perfil={perfil} aoConcluir={setPerfil} />
  )
  const menu = (
    <MenuLateral nome={usuario.nome} conversas={conversas} comDestinos={temEspaco} aoAbrirConversa={abrirConversa} />
  )

  return (
    <AppShell contentPadding={0} variant="wash" height="auto" mobileNav={false} sideNav={temEspaco ? menu : undefined}>
      {!temEspaco && (
        <>
          <header className="topo some-no-foco">
            <IconButton size="lg" variant="ghost" icon={<Icon icon={Menu} />} label="Abrir menu" onClick={() => setMenuAberto(true)} />
            <Text weight="semibold">{NOME_DO_APP}</Text>
          </header>
          <Drawer isOpen={menuAberto} onOpenChange={setMenuAberto} side="start" width={300} padding={0} label="Menu">
            {menu}
          </Drawer>
        </>
      )}
      <div className="conteudo">
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={inicio} />
            <Route path="/dashboard" element={<Dashboard perfil={perfil} />} />
            <Route path="/materias" element={<Materias />} />
            <Route path="/metas" element={<Metas perfil={perfil} />} />
            <Route path="/sessoes" element={<Sessoes />} />
            <Route
              path="/agente"
              element={
                <Agente
                  key={conversas.atualId} // trocar de conversa recomeça a página
                  conversas={conversas}
                  aoConfirmar={async () => setPerfil(await buscarPerfil())}
                />
              }
            />
            <Route
              path="/conta"
              element={<Conta usuario={usuario} aoAtualizar={aoAtualizar} aoSair={sairDaConta} />}
            />
            <Route path="/configuracao" element={<Configuracao perfil={perfil} aoSalvar={setPerfil} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        {COM_ATALHO.includes(pathname) && (
          <div className="atalho-agente some-no-foco">
            <IconButton size="lg" variant="primary" icon={<Icon icon={MessageSquare} />} label="Falar com o agente" href="/agente" />
          </div>
        )}
      </div>
      {!temEspaco && <BarraDeBaixo />}
    </AppShell>
  )
}
