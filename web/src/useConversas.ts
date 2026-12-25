import { useEffect, useState } from 'react'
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

  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(lista))
    } catch {
      // Sem espaço ou bloqueado pelo navegador: a conversa vale só até fechar a página.
    }
  }, [chave, lista])

  return {
    lista,
    atualId,
    mensagens: lista.find((conversa) => conversa.id === atualId)?.mensagens ?? [],
    abrir: (id?: string) => setAtualId(id ?? crypto.randomUUID()),
    guardar: (id: string, mensagens: Mensagem[]) =>
      setLista((atual) => [{ id, mensagens }, ...atual.filter((outra) => outra.id !== id)].slice(0, MAXIMO)),
    apagarTudo: () => localStorage.removeItem(chave),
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
