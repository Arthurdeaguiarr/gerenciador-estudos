import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import type { Usuario } from '../api/auth'
import { buscarPerfil, type Perfil } from '../api/perfil'
import { Configuracao } from '../paginas/Configuracao'
import { Materias } from '../paginas/Materias'
import { Metas } from '../paginas/Metas'
import { Painel } from '../paginas/Painel'
import { PrimeirosPassos } from '../paginas/PrimeirosPassos'
import { Cabecalho } from './Cabecalho'

export function AreaLogada({ usuario, aoSair }: { usuario: Usuario; aoSair: () => void }) {
  // undefined = carregando; null = ainda não respondeu às perguntas.
  const [perfil, setPerfil] = useState<Perfil | null>()
  const [erro, setErro] = useState('')

  useEffect(() => {
    buscarPerfil().then(setPerfil, (e: Error) => setErro(e.message))
  }, [])

  if (perfil === undefined) {
    return <main><p role={erro ? 'alert' : 'status'}>{erro || 'Carregando…'}</p></main>
  }

  // O painel só aparece depois de concluir a configuração inicial.
  const inicio = perfil?.configurado ? (
    <Painel usuario={usuario} />
  ) : (
    <PrimeirosPassos usuario={usuario} perfil={perfil} aoConcluir={setPerfil} />
  )

  return (
    <>
      <Cabecalho aoSair={aoSair} />
      <Routes>
        <Route path="/" element={inicio} />
        <Route path="/materias" element={<Materias />} />
        <Route path="/metas" element={<Metas perfil={perfil} />} />
        <Route path="/configuracao" element={<Configuracao perfil={perfil} aoSalvar={setPerfil} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
