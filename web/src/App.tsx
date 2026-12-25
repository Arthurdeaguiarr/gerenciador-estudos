import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@astryxdesign/core/AppShell'
import { buscarUsuario, type Usuario } from './api/auth'
import { definirAoPerderLogin, ErroApi } from './api/cliente'
import { Carregando } from './componentes/Pagina'
import { Cadastro } from './paginas/Cadastro'
import { Login } from './paginas/Login'

// Quem ainda não entrou não precisa baixar o resto do app.
const AreaLogada = lazy(() => import('./componentes/AreaLogada').then((m) => ({ default: m.AreaLogada })))

export function App() {
  // undefined = ainda não sabemos; null = sem login.
  const [usuario, setUsuario] = useState<Usuario | null>()
  const [erro, setErro] = useState('')

  // O cookie não pode ser lido aqui, então perguntamos ao servidor quem está logado.
  // Sem login, aqui ou em qualquer chamada depois, a tela volta para /login.
  useEffect(() => {
    definirAoPerderLogin(() => setUsuario(null))
    buscarUsuario()
      .then(setUsuario)
      .catch((e: unknown) => {
        if (e instanceof ErroApi && e.status === 401) return
        setErro('Não foi possível falar com o servidor. Recarregue a página.')
      })
  }, [])

  if (usuario === undefined) {
    return <AppShell contentPadding={4} variant="wash"><Carregando erro={erro} /></AppShell>
  }

  if (usuario === null) {
    return (
      <AppShell contentPadding={0} variant="wash">
        <Routes>
          <Route path="/login" element={<Login aoEntrar={setUsuario} />} />
          <Route path="/cadastro" element={<Cadastro aoEntrar={setUsuario} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AppShell>
    )
  }

  return (
    <Suspense fallback={<AppShell contentPadding={4} variant="wash"><Carregando /></AppShell>}>
      <AreaLogada usuario={usuario} aoAtualizar={setUsuario} aoSair={() => setUsuario(null)} />
    </Suspense>
  )
}
