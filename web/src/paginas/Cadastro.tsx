import { useState } from 'react'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { cadastrar, type Usuario } from '../api/auth'
import { erroSe, Formulario } from '../componentes/Formulario'
import { TelaDeEntrada } from '../componentes/TelaDeEntrada'

export function Cadastro({ aoEntrar }: { aoEntrar: (usuario: Usuario) => void }) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  return (
    <TelaDeEntrada titulo="Criar conta">
      <Formulario
        textoBotao="Criar conta"
        larguraTotal
        valido={nome.trim() !== '' && email.includes('@') && senha.length >= 8}
        aoEnviar={async () => aoEntrar(await cadastrar({ nome, email, senha }))}
      >
        {(tentou) => (
          <>
            <TextInput
              label="Nome" htmlName="nome" autoComplete="name"
              value={nome} onChange={setNome}
              status={erroSe(tentou && !nome.trim())}
            />
            <TextInput
              label="E-mail" type="email" htmlName="email" autoComplete="email"
              value={email} onChange={setEmail}
              status={erroSe(tentou && !email.includes('@'), 'Informe um e-mail válido.')}
            />
            <TextInput
              label="Senha" type="password" htmlName="senha" autoComplete="new-password"
              description="Pelo menos 8 caracteres."
              value={senha} onChange={setSenha}
              status={erroSe(tentou && senha.length < 8, 'Use pelo menos 8 caracteres.')}
            />
          </>
        )}
      </Formulario>
      <Text type="supporting">Já tem conta? <Link type="supporting" href="/login">Entre</Link></Text>
    </TelaDeEntrada>
  )
}
