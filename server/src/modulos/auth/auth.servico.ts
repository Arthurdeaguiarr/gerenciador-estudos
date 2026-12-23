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
    throw traduzirEmailRepetido(erro)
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

export async function atualizarUsuario(
  id: number,
  dados: { nome?: string; email?: string; novaSenha?: string; senhaAtual: string },
) {
  await conferirSenha(id, dados.senhaAtual)
  const senhaHash = dados.novaSenha && (await bcrypt.hash(dados.novaSenha, CUSTO_HASH))
  try {
    return await repositorio.atualizar(id, { nome: dados.nome, email: dados.email, senhaHash })
  } catch (erro) {
    throw traduzirEmailRepetido(erro)
  }
}

export async function excluirUsuario(id: number, senhaAtual: string) {
  await conferirSenha(id, senhaAtual)
  await repositorio.excluir(id)
}

// Pedir a senha de novo protege quem deixou o app aberto em outro computador.
async function conferirSenha(id: number, senha: string) {
  const usuario = await repositorio.buscarComSenha(id)
  if (!usuario || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    throw new ErroApp(400, 'SENHA_INCORRETA', 'A senha atual está incorreta.')
  }
}

// Deixar o banco barrar o e-mail repetido evita que dois cadastros simultâneos
// passem por uma consulta feita antes.
function traduzirEmailRepetido(erro: unknown) {
  if (ehErroPrisma(erro, 'REPETIDO')) {
    return new ErroApp(409, 'EMAIL_EM_USO', 'Já existe uma conta com este e-mail.')
  }
  return erro
}
