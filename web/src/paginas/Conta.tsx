import { useState } from 'react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { atualizarConta, excluirConta, type Usuario } from '../api/auth'
import { Aviso } from '../componentes/Aviso'
import { erroSe, Formulario } from '../componentes/Formulario'
import { Pagina, Secao } from '../componentes/Pagina'

type Props = { usuario: Usuario; aoAtualizar: (usuario: Usuario) => void; aoExcluir: () => void }

export function Conta({ usuario, aoAtualizar, aoExcluir }: Props) {
  return (
    <Pagina titulo="Sua conta" largura={640}>
      <DadosDaConta usuario={usuario} aoAtualizar={aoAtualizar} />
      <ExcluirConta aoExcluir={aoExcluir} />
    </Pagina>
  )
}

function DadosDaConta({ usuario, aoAtualizar }: Pick<Props, 'usuario' | 'aoAtualizar'>) {
  const [nome, setNome] = useState(usuario.nome)
  const [email, setEmail] = useState(usuario.email)
  const [novaSenha, setNovaSenha] = useState('')
  const [senhaAtual, setSenhaAtual] = useState('')
  const [aviso, setAviso] = useState('')

  const senhaCurta = novaSenha !== '' && novaSenha.length < 8

  async function salvar() {
    setAviso('')
    // Nova senha vazia = não trocar.
    aoAtualizar(await atualizarConta({ nome, email, novaSenha: novaSenha || undefined, senhaAtual }))
    setNovaSenha('')
    setSenhaAtual('')
    setAviso('Dados salvos.')
  }

  return (
    <Secao titulo="Dados de acesso">
      <Aviso tipo="success" texto={aviso} />
      <Formulario
        textoBotao="Salvar"
        valido={nome.trim() !== '' && email.includes('@') && !senhaCurta && senhaAtual !== ''}
        aoEnviar={salvar}
      >
        {(tentou) => (
          <>
            <TextInput
              label="Nome" htmlName="nome" autoComplete="name" value={nome} onChange={setNome}
              status={erroSe(tentou && !nome.trim())}
            />
            <TextInput
              label="E-mail" type="email" htmlName="email" autoComplete="email" value={email} onChange={setEmail}
              status={erroSe(tentou && !email.includes('@'), 'Informe um e-mail válido.')}
            />
            <TextInput
              label="Nova senha" type="password" htmlName="novaSenha" autoComplete="new-password"
              description="Deixe vazio para manter a atual." value={novaSenha} onChange={setNovaSenha}
              status={erroSe(tentou && senhaCurta, 'Use pelo menos 8 caracteres.')}
            />
            <TextInput
              label="Senha atual" type="password" htmlName="senhaAtual" autoComplete="current-password"
              description="Necessária para salvar qualquer mudança." value={senhaAtual} onChange={setSenhaAtual}
              status={erroSe(tentou && !senhaAtual)}
            />
          </>
        )}
      </Formulario>
    </Secao>
  )
}

function ExcluirConta({ aoExcluir }: Pick<Props, 'aoExcluir'>) {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const confirmacao = useImperativeAlertDialog()

  async function excluir() {
    confirmacao.hide()
    try {
      await excluirConta(senha)
      aoExcluir()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
    }
  }

  return (
    <Secao titulo="Excluir a conta">
      <Text as="p">Apaga suas matérias, metas, sessões e respostas.</Text>
      <Aviso tipo="error" texto={erro} />
      <Formulario
        textoBotao="Excluir minha conta"
        variante="destructive"
        valido={senha !== ''}
        aoEnviar={async () => {
          setErro('')
          confirmacao.show({
            title: 'Excluir sua conta?',
            description: 'Todos os seus dados serão apagados. Isso não pode ser desfeito.',
            actionLabel: 'Excluir tudo',
            cancelLabel: 'Cancelar',
            onAction: excluir,
          })
        }}
      >
        {(tentou) => (
          <TextInput
            label="Senha atual para excluir" type="password" htmlName="senhaExcluir" autoComplete="current-password"
            value={senha} onChange={setSenha} status={erroSe(tentou && !senha)}
          />
        )}
      </Formulario>
      {confirmacao.element}
    </Secao>
  )
}
