import { createHash } from 'node:crypto'
import type { CookieOptions, NextFunction, Request, Response } from 'express'
import { jwtVerify, SignJWT } from 'jose'
import { env } from '../env.js'
import { buscarComSenha } from '../modulos/auth/auth.repositorio.js'
import { ErroApp } from './erros.js'

// Acrescenta usuarioId ao tipo Request do Express. Só tem valor depois de autenticar().
declare global {
  namespace Express {
    interface Request {
      usuarioId: number
    }
  }
}

const NOME_COOKIE = 'sessao'
const DIAS_DE_LOGIN = 7
const chave = new TextEncoder().encode(env.JWT_SECRET)

const opcoesCookie: CookieOptions = {
  httpOnly: true, // o JavaScript da página não consegue ler
  sameSite: 'lax', // outros sites não conseguem enviar em um POST
  secure: process.env.NODE_ENV === 'production', // só HTTPS em produção
}

// Um resumo do hash da senha vai dentro do token. Se a senha muda, o resumo muda junto,
// e os logins abertos em outros aparelhos deixam de valer.
function resumoDaSenha(senhaHash: string) {
  return createHash('sha256').update(senhaHash).digest('base64url')
}

export async function iniciarLogin(res: Response, usuarioId: number) {
  const usuario = await buscarComSenha(usuarioId)
  if (!usuario) throw semLogin()

  const token = await new SignJWT({ senha: resumoDaSenha(usuario.senhaHash) })
    .setProtectedHeader({ alg: 'HS256' }) // método de assinatura
    .setSubject(String(usuarioId)) // de quem é o token
    .setIssuedAt() // quando foi criado
    .setExpirationTime(`${DIAS_DE_LOGIN}d`) // quando vence
    .sign(chave) // assina com o meu JWT_SECRET

  res.cookie(NOME_COOKIE, token, {
    ...opcoesCookie,
    maxAge: DIAS_DE_LOGIN * 24 * 60 * 60 * 1000,
  })
}

export function encerrarLogin(res: Response) {
  res.clearCookie(NOME_COOKIE, opcoesCookie)
}

export async function autenticar(req: Request, _res: Response, next: NextFunction) {
  // Sem cookie, token vencido ou adulterado: para quem chama, é tudo falta de login.
  const { payload } = await jwtVerify(req.cookies[NOME_COOKIE], chave, {
    algorithms: ['HS256'],
  }).catch(() => {
    throw semLogin()
  })

  // O token está certo, mas a conta pode ter sido excluída ou a senha trocada.
  const usuario = await buscarComSenha(Number(payload.sub))
  if (!usuario || payload.senha !== resumoDaSenha(usuario.senhaHash)) throw semLogin()

  req.usuarioId = usuario.id
  next()
}

function semLogin() {
  return new ErroApp(401, 'NAO_AUTENTICADO', 'Entre na sua conta para continuar.')
}
