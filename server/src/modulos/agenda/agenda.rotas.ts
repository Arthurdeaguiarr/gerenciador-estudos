import { Router } from 'express'
import { z } from 'zod'
import { ERRO_FIM, lerId, terminaDepois } from '../../validacao.js'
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

const esquemaIndisponibilidade = z
  .object({
    data: z.iso.date('Informe uma data válida.'),
    inicioMinuto: z.int().min(0).max(1439),
    fimMinuto: z.int().min(1).max(1440),
  })
  .refine(terminaDepois, ERRO_FIM)

export const rotasIndisponibilidades = Router()

rotasIndisponibilidades.get('/', async (req, res) => {
  res.json(await servico.listarIndisponibilidades(req.usuarioId))
})

rotasIndisponibilidades.post('/', async (req, res) => {
  const dados = esquemaIndisponibilidade.parse(req.body)
  res.status(201).json(await servico.criarIndisponibilidade(req.usuarioId, dados))
})

rotasIndisponibilidades.delete('/:id', async (req, res) => {
  await servico.excluirIndisponibilidade(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})
