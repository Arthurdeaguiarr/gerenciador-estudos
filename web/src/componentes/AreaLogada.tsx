import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@astryxdesign/core/AppShell'
import type { Mensagem } from '../api/agente'
import type { Usuario } from '../api/auth'
import { buscarPerfil, type Perfil } from '../api/perfil'
import { Painel } from '../paginas/Painel'
import { PrimeirosPassos } from '../paginas/PrimeirosPassos'
import { Marca } from './Marca'
import { Navegacao } from './Navegacao'
import { Carregando } from './Pagina'

// Estas páginas só são baixadas quando abertas, para o app abrir mais rápido.
const Agente = lazy(() => import('../paginas/Agente').then((m) => ({ default: m.Agente })))
const Configuracao = lazy(() => import('../paginas/Configuracao').then((m) => ({ default: m.Configuracao })))
const Conta = lazy(() => import('../paginas/Conta').then((m) => ({ default: m.Conta })))
const Dashboard = lazy(() => import('../paginas/Dashboard').then((m) => ({ default: m.Dashboard })))
const Materias = lazy(() => import('../paginas/Materias').then((m) => ({ default: m.Materias })))
const Metas = lazy(() => import('../paginas/Metas').then((m) => ({ default: m.Metas })))
const Sessoes = lazy(() => import('../paginas/Sessoes').then((m) => ({ default: m.Sessoes })))

type Props = { usuario: Usuario; aoAtualizar: (usuario: Usuario) => void; aoSair: () => void }

export function AreaLogada({ usuario, aoAtualizar, aoSair }: Props) {
  // undefined = carregando; null = ainda não respondeu às perguntas.
  const [perfil, setPerfil] = useState<Perfil | null>()
  const [conversa, setConversa] = useState<Mensagem[]>([])
  const [erro, setErro] = useState('')

  useEffect(() => {
    buscarPerfil().then(setPerfil, (e: Error) => setErro(e.message))
  }, [])

  if (perfil === undefined) {
    return <AppShell contentPadding={4} variant="wash"><Carregando erro={erro} /></AppShell>
  }

  // O painel só aparece depois de concluir a configuração inicial.
  const inicio = perfil?.configurado ? (
    <Painel usuario={usuario} />
  ) : (
    <PrimeirosPassos usuario={usuario} perfil={perfil} aoConcluir={setPerfil} />
  )

  return (
    <AppShell contentPadding={4} variant="wash" topNav={<Navegacao aoSair={aoSair} />} mobileNav={false}>
      <div className="area-com-menu">
        <Link to="/" className="topo-marca"><Marca /></Link>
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
                  conversa={conversa}
                  setConversa={setConversa}
                  aoConfirmar={async () => setPerfil(await buscarPerfil())}
                />
              }
            />
            <Route
              path="/conta"
              element={<Conta usuario={usuario} aoAtualizar={aoAtualizar} aoExcluir={aoSair} />}
            />
            <Route path="/configuracao" element={<Configuracao perfil={perfil} aoSalvar={setPerfil} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </AppShell>
  )
}
