import Anthropic from '@anthropic-ai/sdk'
import { env } from '../../env.js'
import { ErroApp } from '../../middlewares/erros.js'

// Único arquivo que fala com o fornecedor da IA. Trocar de fornecedor começa aqui.

type Pedido = {
  instrucoes: string
  ferramentas: Anthropic.Beta.BetaTool[]
  mensagens: Anthropic.Beta.BetaMessageParam[]
  podeUsarFerramentas: boolean
  prazo: AbortSignal // cancela o pedido quando o tempo acaba
}

let cliente: Anthropic | undefined

async function responder(pedido: Pedido) {
  try {
    // Criado no primeiro uso: sem credencial, só o agente para, não o servidor.
    cliente ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY || undefined, maxRetries: 1 })

    return await cliente.beta.messages.create(
      {
        model: env.IA_MODELO,
        max_tokens: 16000,
        output_config: { effort: 'low' }, // responde mais rápido, para caber no prazo
        cache_control: { type: 'ephemeral' }, // cada volta do ciclo reaproveita a anterior
        // Se o modelo recusar por segurança, a API tenta em outro sozinha.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: pedido.instrucoes,
        tools: pedido.ferramentas,
        tool_choice: { type: pedido.podeUsarFerramentas ? 'auto' : 'none' },
        messages: pedido.mensagens,
      },
      { signal: pedido.prazo },
    )
  } catch (erro) {
    // Sem chave, sem crédito, fora do ar ou demorou: para o usuário, é tudo o mesmo.
    if (erro instanceof Anthropic.AnthropicError) {
      console.error('IA indisponível:', erro.name, erro.message)
      throw new ErroApp(
        503,
        'IA_INDISPONIVEL',
        'O agente está indisponível agora. Você pode editar o plano manualmente.',
      )
    }
    throw erro
  }
}

// Em um objeto, para os testes trocarem a função por uma falsa.
export const ia = { responder }
