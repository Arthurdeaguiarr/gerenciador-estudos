import { useEffect, useRef, useState } from 'react'
import type { Mensagem } from './api/agente'

export type Conversa = { id: string; mensagens: Mensagem[] }
export type Conversas = ReturnType<typeof useConversas>

const MAXIMO = 10 // as mais antigas saem da lista

// As conversas com o agente ficam só neste navegador, e não no banco. A chave tem o id
// do usuário para duas contas no mesmo computador não verem as conversas uma da outra.
export function useConversas(usuarioId: number) {
  const chave = `cadencia-conversas-${usuarioId}`
  const [lista, setLista] = useState<Conversa[]>(() => ler(chave)) // da mais nova para a mais antiga
  // Uma conversa nova já tem id, mas só entra na lista quando o agente responde.
  const [atualId, setAtualId] = useState<string>(() => crypto.randomUUID())
  const saiu = useRef(false)

  // O navegador avisa quando outra aba muda as conversas. Valor vazio: ela saiu da conta.
  useEffect(() => {
    function aoMudar(evento: StorageEvent) {
      if (evento.key !== chave) return
      saiu.current = evento.newValue === null
      setLista(ler(chave))
    }
    window.addEventListener('storage', aoMudar)
    return () => window.removeEventListener('storage', aoMudar)
  }, [chave])

  // Acrescenta ao que está salvo agora, e não ao que esta página tinha quando perguntou:
  // enquanto o agente pensava, outra aba ou outra pergunta pode ter gravado algo.
  function guardar(id: string, novas: Mensagem[]) {
    if (saiu.current) return
    const salvas = ler(chave)
    const anteriores = salvas.find((conversa) => conversa.id === id)?.mensagens ?? []
    const outras = salvas.filter((conversa) => conversa.id !== id)
    const nova = [{ id, mensagens: [...anteriores, ...novas] }, ...outras].slice(0, MAXIMO)
    localStorage.setItem(chave, JSON.stringify(nova))
    setLista(nova)
  }

  return {
    lista,
    atualId,
    mensagens: lista.find((conversa) => conversa.id === atualId)?.mensagens ?? [],
    abrir: (id?: string) => setAtualId(id ?? crypto.randomUUID()),
    guardar,
    apagarTudo: () => {
      saiu.current = true
      localStorage.removeItem(chave)
    },
  }
}

function ler(chave: string): Conversa[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]')
    return Array.isArray(salvo) ? salvo.filter((conversa: Conversa) => conversa?.mensagens?.length > 0) : []
  } catch {
    return [] // o texto salvo não é um JSON válido
  }
}
