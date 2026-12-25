import { Router } from 'express'
import { z } from 'zod'
import { autenticar, encerrarLogin, iniciarLogin } from '../../middlewares/autenticacao.js'
import { limiteCadastro, limiteLogin } from '../../middlewares/limites.js'
import * as servico from './auth.servico.js'

const email = z.string().trim().toLowerCase().max(191).pipe(z.email('Informe um e-mail válido.'))

const nome = z.string().trim().min(1, 'Informe seu nome.').max(100, 'O nome vai até 100 caracteres.')
const senhaNova = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  // O bcrypt ignora o que passa de 72 bytes (letras com acento ocupam 2).
  .refine((senha) => Buffer.byteLength(senha) <= 72, 'A senha é longa demais.')
const senhaAtual = z.string().min(1, 'Informe sua senha atual.')

const esquemaCadastro = z.object({ nome, email, senha: senhaNova })

const esquemaConta = z.object({
  nome: nome.optional(),
  email: email.optional(),
  novaSenha: senhaNova.optional(),
  senhaAtual,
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

rotasUsuario.patch('/', limiteLogin, async (req, res) => {
  const usuario = await servico.atualizarUsuario(req.usuarioId, esquemaConta.parse(req.body))
  await iniciarLogin(res, usuario.id) // trocar a senha derruba os logins antigos, menos este
  res.json(usuario)
})

rotasUsuario.delete('/', limiteLogin, async (req, res) => {
  const dados = z.object({ senhaAtual }).parse(req.body)
  await servico.excluirUsuario(req.usuarioId, dados.senhaAtual)
  encerrarLogin(res)
  res.status(204).end()
})
