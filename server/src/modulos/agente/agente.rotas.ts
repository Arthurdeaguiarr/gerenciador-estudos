import { Router } from 'express'
import { z } from 'zod'
import { limiteIA } from '../../middlewares/limites.js'
import { lerId } from '../../validacao.js'
import * as agente from './agente.servico.js'
import * as propostas from './propostas.servico.js'

// O navegador guarda a conversa e envia as últimas mensagens. Só texto é aceito.
const esquemaConversa = z.object({
  mensagens: z
    .array(
      z.discriminatedUnion('autor', [
        z.object({
          autor: z.literal('usuario'),
          texto: z.string().trim().min(1, 'Escreva uma mensagem.').max(2000, 'A mensagem vai até 2000 caracteres.'),
        }),
        // A resposta da IA pode ser longa. Cortar aqui evita travar a conversa por causa dela.
        z.object({
          autor: z.literal('assistente'),
          texto: z.string().trim().min(1).transform((texto) => texto.slice(0, 4000)),
        }),
      ]),
    )
    .min(1)
    .max(10)
    .refine(
      (lista) => lista[0]?.autor === 'usuario' && lista.at(-1)?.autor === 'usuario',
      'A conversa precisa começar e terminar com uma mensagem sua.',
    ),
})

export const rotasAgente = Router()

rotasAgente.post('/mensagens', limiteIA, async (req, res) => {
  const { mensagens } = esquemaConversa.parse(req.body)
  res.json(await agente.conversar(req.usuarioId, mensagens))
})

export const rotasPropostas = Router()

rotasPropostas.get('/pendente', async (req, res) => {
  res.json(await propostas.buscarPendente(req.usuarioId))
})

rotasPropostas.post('/:id/confirmar', async (req, res) => {
  await propostas.confirmar(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})

rotasPropostas.post('/:id/recusar', async (req, res) => {
  await propostas.recusar(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})
