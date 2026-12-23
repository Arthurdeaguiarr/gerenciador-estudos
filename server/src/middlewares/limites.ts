import { rateLimit } from 'express-rate-limit'
import { ErroApp } from './erros.js'

function recusar() {
  throw new ErroApp(429, 'MUITAS_TENTATIVAS', 'Muitas tentativas. Tente de novo mais tarde.')
}

// A contagem é por IP e fica na memória do servidor: zera quando ele reinicia.
export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, // só as tentativas que falham contam
  handler: recusar,
})

// Cada mensagem custa dinheiro. Aqui a contagem é por usuário, não por IP.
export const limiteIA = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.usuarioId),
  handler: recusar,
})

export const limiteCadastro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  handler: recusar,
})
