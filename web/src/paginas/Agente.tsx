import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CalendarX2 } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { ChatComposer, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import * as api from '../api/agente'
import { Aviso } from '../componentes/Aviso'
import { CartaoProposta } from '../componentes/CartaoProposta'
import { FormularioImprevisto } from '../componentes/FormularioImprevisto'
import { Janela } from '../componentes/Janela'
import { Pagina } from '../componentes/Pagina'

type Props = {
  // A conversa fica na AreaLogada para não sumir ao trocar de página.
  conversa: api.Mensagem[]
  setConversa: Dispatch<SetStateAction<api.Mensagem[]>>
  aoConfirmar: () => Promise<void> // o primeiro plano confirmado libera o painel
}

export function Agente({ conversa, setConversa, aoConfirmar }: Props) {
  // Outras páginas podem trazer um texto pronto, que o usuário revisa e envia.
  const estado = useLocation().state as { texto?: string; imprevisto?: boolean } | null
  const [texto, setTexto] = useState(estado?.texto ?? '')
  const [informando, setInformando] = useState(estado?.imprevisto ?? false) // a janela do imprevisto
  const [proposta, setProposta] = useState<api.Proposta | null>(null)
  const [enviada, setEnviada] = useState('') // a pergunta que espera resposta
  const pensando = enviada !== ''
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  // O texto e a janela já foram lidos acima; limpar evita que voltem ao recarregar.
  const navegar = useNavigate()
  useEffect(() => {
    void navegar('.', { replace: true, state: null })
  }, [])

  useEffect(() => {
    api.buscarProposta().then(setProposta, (e: Error) => setErro(e.message))
  }, [])

  // Devolve true se o agente respondeu.
  async function perguntar(pergunta: string) {
    const nova: api.Mensagem[] = [...conversa, { autor: 'usuario', texto: pergunta }]
    setErro('')
    setAviso('')
    setEnviada(pergunta)
    try {
      const resposta = await api.conversar(ultimas(nova))
      // Só entra na conversa o que teve resposta; com erro, o texto volta para o campo.
      setConversa([...nova, { autor: 'assistente', texto: resposta.texto }])
      if (resposta.proposta) setProposta(resposta.proposta)
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      return false
    } finally {
      setEnviada('')
    }
  }

  // O campo se limpa sozinho ao enviar. Com erro, o texto volta para tentar de novo.
  async function enviar(mensagem: string) {
    if (!mensagem.trim() || mensagem.length > LIMITE || pensando) return
    setTexto('')
    if (!(await perguntar(mensagem))) setTexto(mensagem)
  }

  async function responder(acao: () => Promise<void>, mensagem: string) {
    setErro('')
    try {
      await acao()
      setProposta(null)
      setAviso(mensagem)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
    }
  }

  return (
    <Pagina
      titulo="Agente de estudos"
      descricao="Peça um plano, mude suas metas ou conte um imprevisto."
      largura={720}
      acoes={<Button label="Surgiu um imprevisto" icon={<Icon icon={CalendarX2} />} onClick={() => setInformando(true)} />}
    >
      <ChatLayout
        density="compact"
        style={{ minHeight: '65dvh' }}
        composer={
          <ChatComposer
            value={texto}
            onChange={setTexto}
            onSubmit={(mensagem) => void enviar(mensagem)}
            isDisabled={pensando}
            placeholder="Escreva para o agente"
            status={texto.length > LIMITE ? { type: 'error', message: `Use até ${LIMITE} caracteres.` } : undefined}
          />
        }
      >
        <VStack gap={4}>
          <ChatMessageList align="top">
            {conversa.map((mensagem, i) => (
              <ChatMessage key={i} sender={mensagem.autor === 'usuario' ? 'user' : 'assistant'}>
                <ChatMessageBubble>{mensagem.texto}</ChatMessageBubble>
              </ChatMessage>
            ))}
            {pensando && (
              <ChatMessage sender="user">
                <ChatMessageBubble>{enviada}</ChatMessageBubble>
              </ChatMessage>
            )}
          </ChatMessageList>

          {pensando && (
            <HStack gap={2} align="center" role="status">
              <Spinner size="sm" />
              <Text color="secondary">O agente está pensando. Pode levar até 30 segundos.</Text>
            </HStack>
          )}

          {proposta && !pensando && (
            <CartaoProposta
              proposta={proposta}
              aoConfirmar={() =>
                responder(async () => {
                  await api.confirmarProposta(proposta.id)
                  await aoConfirmar()
                }, 'Plano salvo.')
              }
              aoRecusar={() =>
                responder(() => api.recusarProposta(proposta.id), 'Proposta recusada. Seu plano continua como estava.')
              }
            />
          )}

          <Aviso tipo="error" texto={erro} acao={<Button size="sm" label="Editar as metas manualmente" href="/metas" />} />
          <Aviso tipo="success" texto={aviso} acao={<Button size="sm" label="Ver o início" href="/" />} />

          {conversa.length === 0 && !proposta && !pensando && !erro && !aviso && (
            <VStack gap={2} align="start">
              <Text color="secondary">Alguns pedidos para começar:</Text>
              {EXEMPLOS.map((exemplo) => (
                <Button key={exemplo} label={exemplo} onClick={() => setTexto(exemplo)} />
              ))}
            </VStack>
          )}
        </VStack>
      </ChatLayout>

      {informando && (
        <Janela
          titulo="Surgiu um imprevisto"
          descricao="Informe o horário que você perdeu. Ele sai da sua agenda e o agente propõe um novo plano."
          aoFechar={() => setInformando(false)}
        >
          <FormularioImprevisto
            aoCancelar={() => setInformando(false)}
            aoRegistrar={(pedido) => {
              setInformando(false)
              void enviar(pedido) // se a IA falhar, o pedido fica no campo
            }}
          />
        </Janela>
      )}
    </Pagina>
  )
}

const LIMITE = 2000
const EXEMPLOS = [
  'Monte um plano para esta semana.',
  'Quero mais prática e menos teoria.',
  'Não cabe tudo. O que priorizar?',
]

// O servidor aceita até 10 mensagens, começando por uma do usuário.
function ultimas(conversa: api.Mensagem[]) {
  const recentes = conversa.slice(-10)
  return recentes[0]?.autor === 'assistente' ? recentes.slice(1) : recentes
}
