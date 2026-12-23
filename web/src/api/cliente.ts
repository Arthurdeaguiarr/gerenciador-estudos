// Erro que o servidor devolveu, com o status para a tela decidir o que fazer.
export class ErroApi extends Error {
  constructor(
    public status: number,
    public codigo: string,
    mensagem: string,
  ) {
    super(mensagem)
  }
}

// O App registra aqui o que fazer quando o login vence no meio do uso.
let aoPerderLogin = () => {}

export function definirAoPerderLogin(funcao: () => void) {
  aoPerderLogin = funcao
}

// O <T> é o tipo da resposta: quem chama diz o que espera receber.
export async function chamarApi<T>(metodo: string, rota: string, corpo?: unknown): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(`/api${rota}`, {
      method: metodo,
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, 'SEM_CONEXAO', 'Sem conexão com o servidor.')
  }

  // Se o servidor estiver fora do ar, a resposta pode não ser JSON.
  const dados = await resposta.json().catch(() => undefined)

  if (!resposta.ok) {
    const codigo = dados?.erro?.codigo ?? 'ERRO_INTERNO'
    if (codigo === 'NAO_AUTENTICADO') aoPerderLogin()
    throw new ErroApi(
      resposta.status,
      codigo,
      dados?.erro?.mensagem ?? 'Algo deu errado. Tente de novo.',
    )
  }
  return dados as T
}
