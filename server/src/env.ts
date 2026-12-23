import 'dotenv/config'
import { z } from 'zod'

// Confere as variáveis ao iniciar: é melhor falhar aqui do que no meio de um pedido.
const esquema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().startsWith('mysql://'),
  JWT_SECRET: z.string().min(32),
})

const resultado = esquema.safeParse(process.env)

if (!resultado.success) {
  // Mostra só os nomes das variáveis, nunca os valores.
  const nomes = resultado.error.issues.map((problema) => problema.path.join('.'))
  throw new Error(`Variáveis ausentes ou inválidas no .env: ${nomes.join(', ')}`)
}

export const env = resultado.data
