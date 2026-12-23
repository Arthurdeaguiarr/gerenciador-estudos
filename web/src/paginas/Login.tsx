import { Link } from 'react-router'
import { entrar, type Usuario } from '../api/auth'
import { Campo } from '../componentes/Campo'
import { FormularioConta } from '../componentes/FormularioConta'

export function Login({ aoEntrar }: { aoEntrar: (usuario: Usuario) => void }) {
  async function enviar(dados: FormData) {
    aoEntrar(await entrar({ email: String(dados.get('email')), senha: String(dados.get('senha')) }))
  }

  return (
    <FormularioConta
      titulo="Entrar"
      textoBotao="Entrar"
      aoEnviar={enviar}
      rodape={<>Ainda não tem conta? <Link to="/cadastro">Cadastre-se</Link></>}
    >
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
    </FormularioConta>
  )
}
