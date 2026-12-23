import { Router } from 'express'
import { z } from 'zod'
import { esquemaSemana } from '../../validacao.js'
import * as servico from './semanas.servico.js'

export const rotasSemanas = Router()
export const rotasDashboard = Router()

const esquemaPeriodo = z.object({ semanas: z.coerce.number().int().min(1).max(52).default(12) })

rotasDashboard.get('/', async (req, res) => {
  const { semanas } = esquemaPeriodo.parse(req.query)
  res.json(await servico.dashboard(req.usuarioId, semanas))
})

rotasSemanas.get('/', async (req, res) => {
  res.json(await servico.historico(req.usuarioId))
})

rotasSemanas.get('/:inicio', async (req, res) => {
  const inicio = esquemaSemana.parse(req.params.inicio)
  res.json(await servico.buscarSemana(req.usuarioId, inicio))
})

rotasSemanas.post('/:inicio/preparar', async (req, res) => {
  const inicio = esquemaSemana.parse(req.params.inicio)
  res.json(await servico.preparar(req.usuarioId, inicio))
})
