import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { buscarUsuario, type Usuario } from './api/auth'
import { definirAoPerderLogin, ErroApi } from './api/cliente'
import { AreaLogada } from './componentes/AreaLogada'
import { Cadastro } from './paginas/Cadastro'
import { Login } from './paginas/Login'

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

  if (erro) return <main><p role="alert" className="erro">{erro}</p></main>
  if (usuario === undefined) return <main><p role="status">Carregando…</p></main>

  if (usuario === null) {
    return (
      <Routes>
        <Route path="/login" element={<Login aoEntrar={setUsuario} />} />
        <Route path="/cadastro" element={<Cadastro aoEntrar={setUsuario} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return <AreaLogada usuario={usuario} aoSair={() => setUsuario(null)} />
}
