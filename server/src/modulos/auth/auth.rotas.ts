import { Router } from 'express'
import { z } from 'zod'
import { autenticar, encerrarLogin, iniciarLogin } from '../../middlewares/autenticacao.js'
import { limiteCadastro, limiteLogin } from '../../middlewares/limites.js'
import * as servico from './auth.servico.js'

const email = z.string().trim().toLowerCase().max(191).pipe(z.email('Informe um e-mail válido.'))

const esquemaCadastro = z.object({
  nome: z.string().trim().min(1, 'Informe seu nome.').max(100, 'O nome vai até 100 caracteres.'),
  email,
  senha: z
    .string()
    .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
    // O bcrypt ignora o que passa de 72 bytes (letras com acento ocupam 2).
    .refine((senha) => Buffer.byteLength(senha) <= 72, 'A senha é longa demais.'),
})

const esquemaLogin = z.object({
  email,
  senha: z.string().min(1, 'Informe sua senha.'),
})

export const rotasAuth = Router()

rotasAuth.post('/cadastro', limiteCadastro, async (req, res) => {
  const usuario = await servico.cadastrar(esquemaCadastro.parse(req.body))
  await iniciarLogin(res, usuario.id) // quem se cadastra já entra
  res.status(201).json(usuario)
})

rotasAuth.post('/login', limiteLogin, async (req, res) => {
  const usuario = await servico.entrar(esquemaLogin.parse(req.body))
  await iniciarLogin(res, usuario.id)
  res.json(usuario)
})

rotasAuth.post('/logout', autenticar, (_req, res) => {
  encerrarLogin(res)
  res.status(204).end()
})

export const rotasUsuario = Router()

rotasUsuario.get('/', async (req, res) => {
  res.json(await servico.buscarUsuario(req.usuarioId))
})
