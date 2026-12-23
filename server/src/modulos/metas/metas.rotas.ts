import { Router } from 'express'
import { z } from 'zod'
import { diaDaSemana } from '../../dominio/datas.js'
import { ERRO_FIM, lerId, terminaDepois } from '../../validacao.js'
import * as servico from './metas.servico.js'

const esquemaSemana = z.iso
  .date('Informe uma data válida.')
  .refine((data) => diaDaSemana(data) === 1, 'A semana precisa começar em um domingo.')

const MINUTOS_DA_SEMANA = 7 * 24 * 60

const esquemaMinutos = z.object({
  minutosTeoria: z.int().min(0).max(MINUTOS_DA_SEMANA),
  minutosPratica: z.int().min(0).max(MINUTOS_DA_SEMANA),
})

const esquemaMeta = esquemaMinutos.extend({
  materiaId: z.int().positive(),
  semanaInicio: esquemaSemana,
})

const esquemaBlocos = z
  .array(
    z
      .object({
        data: z.iso.date('Informe uma data válida.'),
        inicioMinuto: z.int().min(0).max(1439),
        fimMinuto: z.int().min(1).max(1440),
        tipo: z.enum(['TEORIA', 'PRATICA']),
      })
      .refine(terminaDepois, ERRO_FIM),
  )
  .max(100)

export const rotasMetas = Router()

rotasMetas.post('/', async (req, res) => {
  res.status(201).json(await servico.criar(req.usuarioId, esquemaMeta.parse(req.body)))
})

rotasMetas.patch('/:id', async (req, res) => {
  const id = lerId(req.params.id)
  const minutos = esquemaMinutos.partial().parse(req.body)
  res.json(await servico.atualizar(req.usuarioId, id, minutos))
})

rotasMetas.delete('/:id', async (req, res) => {
  await servico.excluir(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})

rotasMetas.put('/:id/blocos', async (req, res) => {
  const id = lerId(req.params.id)
  res.json(await servico.distribuir(req.usuarioId, id, esquemaBlocos.parse(req.body)))
})

export const rotasSemanas = Router()

// Por enquanto, só o planejado. O realizado entra com as sessões e o painel.
rotasSemanas.get('/:inicio', async (req, res) => {
  const inicio = esquemaSemana.parse(req.params.inicio)
  res.json(await servico.buscarSemana(req.usuarioId, inicio))
})
