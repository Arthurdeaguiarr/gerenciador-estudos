import { Router } from 'express'
import { z } from 'zod'
import { ERRO_FIM, terminaDepois } from '../../validacao.js'
import * as servico from './agenda.servico.js'

const esquemaHorario = z
  .object({
    diaSemana: z.int().min(1).max(7), // 1 = domingo ... 7 = sábado
    inicioMinuto: z.int().min(0).max(1439),
    fimMinuto: z.int().min(1).max(1440), // 1440 = meia-noite, fim do dia
  })
  .refine(terminaDepois, ERRO_FIM)

const esquemaGrade = z.array(esquemaHorario).max(100)

export const rotasDisponibilidade = Router()

rotasDisponibilidade.get('/', async (req, res) => {
  res.json(await servico.listarDisponibilidade(req.usuarioId))
})

rotasDisponibilidade.put('/', async (req, res) => {
  const horarios = esquemaGrade.parse(req.body)
  res.json(await servico.substituirDisponibilidade(req.usuarioId, horarios))
})
