import { useState } from 'react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import { atualizarConta, excluirConta, sair, type Usuario } from '../api/auth'
import { ErroApi } from '../api/cliente'
import { Aviso } from '../componentes/Aviso'
import { erroSe, Formulario } from '../componentes/Formulario'
import { Pagina, Secao } from '../componentes/Pagina'
import { useEnvio } from '../useEnvio'

type Props = { usuario: Usuario; aoAtualizar: (usuario: Usuario) => void; aoSair: () => void }

export function Conta({ usuario, aoAtualizar, aoSair }: Props) {
  return (
    <Pagina titulo="Sua conta" largura={640}>
      <DadosDaConta usuario={usuario} aoAtualizar={aoAtualizar} />
      <ExcluirConta aoExcluir={aoSair} />
      <Sair aoSair={aoSair} />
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
              value={senhaAtual} onChange={setSenhaAtual}
              status={erroSe(tentou && !senhaAtual)}
            />
          </>
        )}
      </Formulario>
    </Secao>
  )
}

function ExcluirConta({ aoExcluir }: { aoExcluir: () => void }) {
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
    <Card padding={4}>
      <Collapsible trigger={<Heading level={3} accessibilityLevel={2}>Excluir a conta</Heading>} defaultIsOpen={false}>
        <VStack gap={3}>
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
        </VStack>
      </Collapsible>
      {confirmacao.element}
    </Card>
  )
}

function Sair({ aoSair }: Pick<Props, 'aoSair'>) {
  const { erro, enviando, enviar } = useEnvio()

  async function encerrar() {
    try {
      await sair()
    } catch (e) {
      // 401 quer dizer que o login já tinha vencido: para o usuário, dá no mesmo.
      if (!(e instanceof ErroApi && e.status === 401)) {
        throw new Error('Não foi possível sair. Tente de novo.')
      }
    }
    aoSair()
  }

  return (
    <>
      <HStack><Button size="lg" label="Sair" isLoading={enviando} onClick={() => enviar(encerrar)} /></HStack>
      <Aviso tipo="error" texto={erro} />
    </>
  )
}
