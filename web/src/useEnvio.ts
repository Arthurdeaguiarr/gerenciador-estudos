import { useState } from 'react'

// O que toda chamada ao servidor precisa: saber se está em andamento e guardar o erro.
export function useEnvio() {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Devolve true se deu certo.
  async function enviar(acao: () => Promise<unknown>) {
    setErro('')
    setEnviando(true)
    try {
      await acao()
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      return false
    } finally {
      setEnviando(false)
    }
  }

  return { erro, enviando, enviar }
}
