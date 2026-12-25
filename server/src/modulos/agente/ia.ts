import { GoogleGenAI, type Interactions } from '@google/genai'
import { env } from '../../env.js'
import { ErroApp } from '../../middlewares/erros.js'

// Único arquivo que fala com o fornecedor da IA (Gemini). Trocar de fornecedor começa aqui.

// A conversa é uma lista de passos: texto do usuário, texto da IA, pedido de
// ferramenta, resultado da ferramenta...
export type Passo = Interactions.Step
export type Ferramenta = Interactions.Function

type Pedido = {
  instrucoes: string
  ferramentas: Ferramenta[]
  passos: Passo[]
  podeUsarFerramentas: boolean
  prazo: AbortSignal // cancela o pedido quando o tempo acaba
}

let cliente: GoogleGenAI | undefined

async function responder(pedido: Pedido): Promise<Passo[]> {
  // Sem chave, só o agente para, não o servidor.
  if (!env.GEMINI_API_KEY) throw indisponivel('falta a GEMINI_API_KEY no .env')
  cliente ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })

  try {
    const resposta = await cliente.interactions.create(
      {
        model: env.IA_MODELO,
        store: false, // não deixa a conversa salva no histórico do Google
        system_instruction: pedido.instrucoes,
        input: pedido.passos,
        tools: pedido.ferramentas,
        generation_config: {
          thinking_level: 'medium', // pensa o bastante para acertar as contas e ainda cabe no prazo
          max_output_tokens: 16000,
          tool_choice: pedido.podeUsarFerramentas ? 'auto' : 'none',
        },
      },
      {
        signal: pedido.prazo,
        // Tenta só mais uma vez, e só se a falha for do Google (5XX). No limite de uso (429),
        // o SDK esperaria o tempo pedido pelo Google, mesmo depois do fim do nosso prazo.
        retries: { strategy: 'attempt-count-backoff', maxRetries: 1, backoff: { maxInterval: 2000 } },
        retry_codes: ['5XX'],
      },
    )
    if (resposta.status === 'failed') throw new Error('o Gemini não concluiu a resposta')
    return resposta.steps ?? []
  } catch (erro) {
    if (erro instanceof Error && 'status' in erro && erro.status === 429) {
      console.error('Limite de uso do Gemini:', erro.message)
      throw new ErroApp(
        429,
        'LIMITE_IA',
        'O agente atingiu o limite de uso do Gemini. Espere um minuto e tente de novo.',
      )
    }
    // Chave inválida, fora do ar ou demorou: para o usuário, é tudo o mesmo.
    throw indisponivel(erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro))
  }
}

// O motivo aparece só no terminal do servidor.
function indisponivel(motivo: string) {
  console.error('IA indisponível:', motivo)
  return new ErroApp(
    503,
    'IA_INDISPONIVEL',
    'O agente está indisponível agora. Você pode editar o plano manualmente.',
  )
}

// Em um objeto, para os testes trocarem a função por uma falsa.
export const ia = { responder }
