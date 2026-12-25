// Faz as ações do mesmo usuário rodarem uma de cada vez, na ordem em que chegaram.
// Serve para "confere e depois grava": sem a fila, duas abas poderiam conferir juntas,
// passar as duas, e gravar horários sobrepostos.
// A fila fica na memória, então só funciona com um servidor rodando (é o nosso caso).
const filas = new Map<number, Promise<unknown>>()

export async function emFila<T>(usuarioId: number, acao: () => Promise<T>): Promise<T> {
  const anterior = filas.get(usuarioId) ?? Promise.resolve()
  const minha = anterior.then(acao, acao) // roda mesmo que a anterior tenha falhado
  filas.set(usuarioId, minha)
  try {
    return await minha
  } finally {
    if (filas.get(usuarioId) === minha) filas.delete(usuarioId) // era a última: limpa a memória
  }
}
