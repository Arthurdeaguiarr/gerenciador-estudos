import bcrypt from 'bcryptjs'
import { ehErroPrisma } from '../../banco.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as repositorio from './auth.repositorio.js'

const CUSTO_HASH = 12

// Usado quando o e-mail não existe, para o login demorar o mesmo tempo nos dois
// casos e não revelar quais e-mails têm conta.
const hashFalso = bcrypt.hashSync('senha que ninguém usa', CUSTO_HASH)

export async function cadastrar(dados: { nome: string; email: string; senha: string }) {
  const senhaHash = await bcrypt.hash(dados.senha, CUSTO_HASH)

  try {
    return await repositorio.criar({ nome: dados.nome, email: dados.email, senhaHash })
  } catch (erro) {
    // Deixar o banco decidir evita que dois
    // cadastros simultâneos passem por uma consulta feita antes.
    if (ehErroPrisma(erro, 'REPETIDO')) {
      throw new ErroApp(409, 'EMAIL_EM_USO', 'Já existe uma conta com este e-mail.')
    }
    throw erro
  }
}

export async function entrar(dados: { email: string; senha: string }) {
  const usuario = await repositorio.buscarPorEmail(dados.email)
  const senhaCorreta = await bcrypt.compare(dados.senha, usuario?.senhaHash ?? hashFalso)

  if (!usuario || !senhaCorreta) {
    throw new ErroApp(401, 'LOGIN_INVALIDO', 'E-mail ou senha incorretos.')
  }

  return { id: usuario.id, nome: usuario.nome, email: usuario.email }
}

export async function buscarUsuario(id: number) {
  const usuario = await repositorio.buscarPorId(id)
  // O token ainda vale, mas a conta foi excluída.
  if (!usuario) throw new ErroApp(401, 'NAO_AUTENTICADO', 'Entre na sua conta para continuar.')
  return usuario
}
