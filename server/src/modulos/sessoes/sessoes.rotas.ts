import { Router } from 'express'
import { z } from 'zod'
import { esquemaSemana, lerId } from '../../validacao.js'
import * as servico from './sessoes.servico.js'

// Chega "2026-12-23T15:00:00.000Z" e vira Date.
const instante = z.iso
  .datetime({ offset: true, error: 'Informe data e hora válidas.' })
  .transform((texto) => new Date(texto))
const atividadeId = z.int('Escolha uma atividade.').positive()

const esquemaSessao = z.object({ atividadeId, inicio: instante, fim: instante })

export const rotasSessoes = Router()

rotasSessoes.get('/', async (req, res) => {
  const semana = esquemaSemana.parse(req.query.semana)
  res.json(await servico.listarDaSemana(req.usuarioId, semana))
})

rotasSessoes.post('/', async (req, res) => {
  res.status(201).json(await servico.registrar(req.usuarioId, esquemaSessao.parse(req.body)))
})

rotasSessoes.post('/cronometro', async (req, res) => {
  const dados = z.object({ atividadeId }).parse(req.body)
  res.status(201).json(await servico.iniciarCronometro(req.usuarioId, dados.atividadeId))
})

rotasSessoes.post('/:id/encerrar', async (req, res) => {
  res.json(await servico.encerrar(req.usuarioId, lerId(req.params.id)))
})

rotasSessoes.patch('/:id', async (req, res) => {
  const id = lerId(req.params.id)
  res.json(await servico.atualizar(req.usuarioId, id, esquemaSessao.partial().parse(req.body)))
})

rotasSessoes.delete('/:id', async (req, res) => {
  await servico.excluir(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})
