import { Router } from 'express'
import { z } from 'zod'
import { lerId } from '../../validacao.js'
import * as servico from './materias.servico.js'

const esquemaMateria = z.object({
  nome: z.string().trim().min(1, 'Informe o nome da matéria.').max(100),
})

const esquemaAtividade = z.object({
  nome: z.string().trim().min(1, 'Informe o nome da atividade.').max(150),
  tipo: z.enum(['TEORIA', 'PRATICA'], 'Escolha teoria ou prática.'),
})

// No PATCH, tudo é opcional: só muda o que for enviado.
const esquemaMateriaParcial = esquemaMateria.extend({ arquivada: z.boolean() }).partial()
const esquemaAtividadeParcial = esquemaAtividade.partial()

export const rotasMaterias = Router()

rotasMaterias.get('/', async (req, res) => {
  res.json(await servico.listar(req.usuarioId))
})

rotasMaterias.post('/', async (req, res) => {
  const { nome } = esquemaMateria.parse(req.body)
  res.status(201).json(await servico.criar(req.usuarioId, nome))
})

rotasMaterias.patch('/:id', async (req, res) => {
  const id = lerId(req.params.id)
  const dados = esquemaMateriaParcial.parse(req.body)
  res.json(await servico.atualizar(req.usuarioId, id, dados))
})

rotasMaterias.post('/:id/atividades', async (req, res) => {
  const materiaId = lerId(req.params.id)
  const dados = esquemaAtividade.parse(req.body)
  res.status(201).json(await servico.criarAtividade(req.usuarioId, materiaId, dados))
})

export const rotasAtividades = Router()

rotasAtividades.patch('/:id', async (req, res) => {
  const id = lerId(req.params.id)
  const dados = esquemaAtividadeParcial.parse(req.body)
  res.json(await servico.atualizarAtividade(req.usuarioId, id, dados))
})

rotasAtividades.delete('/:id', async (req, res) => {
  await servico.excluirAtividade(req.usuarioId, lerId(req.params.id))
  res.status(204).end()
})
