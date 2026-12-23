import { Link } from 'react-router'
import { cadastrar, type Usuario } from '../api/auth'
import { Campo } from '../componentes/Campo'
import { FormularioConta } from '../componentes/FormularioConta'

export function Cadastro({ aoEntrar }: { aoEntrar: (usuario: Usuario) => void }) {
  async function enviar(dados: FormData) {
    aoEntrar(
      await cadastrar({
        nome: String(dados.get('nome')),
        email: String(dados.get('email')),
        senha: String(dados.get('senha')),
      }),
    )
  }

  return (
    <FormularioConta
      titulo="Criar conta"
      textoBotao="Criar conta"
      aoEnviar={enviar}
      rodape={<>Já tem conta? <Link to="/login">Entre</Link></>}
    >
      <Campo rotulo="Nome" name="nome" autoComplete="name" maxLength={100} required />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo
        rotulo="Senha"
        dica="Pelo menos 8 caracteres."
        name="senha"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
      />
    </FormularioConta>
  )
}
