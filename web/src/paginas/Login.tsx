import { useState } from 'react'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { entrar, type Usuario } from '../api/auth'
import { erroSe, Formulario } from '../componentes/Formulario'
import { TelaDeEntrada } from '../componentes/TelaDeEntrada'

export function Login({ aoEntrar }: { aoEntrar: (usuario: Usuario) => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  return (
    <TelaDeEntrada titulo="Entrar">
      <Formulario
        textoBotao="Entrar"
        larguraTotal
        valido={email.includes('@') && senha !== ''}
        aoEnviar={async () => aoEntrar(await entrar({ email, senha }))}
      >
        {(tentou) => (
          <>
            <TextInput
              label="E-mail" type="email" htmlName="email" autoComplete="email"
              value={email} onChange={setEmail}
              status={erroSe(tentou && !email.includes('@'), 'Informe um e-mail válido.')}
            />
            <TextInput
              label="Senha" type="password" htmlName="senha" autoComplete="current-password"
              value={senha} onChange={setSenha}
              status={erroSe(tentou && !senha)}
            />
          </>
        )}
      </Formulario>
      <Text type="supporting">Não tem conta? <Link type="supporting" href="/cadastro">Cadastre-se</Link></Text>
    </TelaDeEntrada>
  )
}
