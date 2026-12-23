import { Router } from 'express'
import { z } from 'zod'
import * as servico from './perfil.servico.js'

const esquemaPerfil = z.object({
  objetivo: z
    .string()
    .trim()
    .min(1, 'Conte qual é o seu objetivo.')
    .max(2000, 'O objetivo vai até 2000 caracteres.'),
  percentualPratica: z.int().min(0).max(100),
  prazoData: z.iso.date('Informe uma data válida.').nullable(),
  prazoDescricao: z.string().trim().max(150).nullable(),
})

export const rotasPerfil = Router()

rotasPerfil.get('/', async (req, res) => {
  res.json(await servico.buscar(req.usuarioId))
})

rotasPerfil.put('/', async (req, res) => {
  res.json(await servico.salvar(req.usuarioId, esquemaPerfil.parse(req.body)))
})

export const rotasConfiguracao = Router()

rotasConfiguracao.post('/concluir', async (req, res) => {
  res.json(await servico.concluirConfiguracao(req.usuarioId))
})
