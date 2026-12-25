import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowUpRight, AudioLines, CornerDownRight } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import * as api from '../api/agente'
import { Aviso } from '../componentes/Aviso'
import { CampoAgente } from '../componentes/CampoAgente'
import { CartaoProposta } from '../componentes/CartaoProposta'
import { JanelaImprevisto } from '../componentes/JanelaImprevisto'
import { NOME_DO_APP } from '../componentes/Marca'
import '../estilos/destaques.css'
import type { Conversas } from '../useConversas'

type Props = {
  conversas: Conversas
  aoConfirmar: () => Promise<void> // o primeiro plano confirmado libera o painel
}

export function Agente({ conversas, aoConfirmar }: Props) {
  const { atualId, mensagens } = conversas
  // Outras páginas podem trazer um texto, que já é enviado ou fica no campo para revisar.
  const estado = useLocation().state as { texto?: string; enviar?: boolean } | null
  const [texto, setTexto] = useState(estado?.enviar ? '' : (estado?.texto ?? ''))
  const [informando, setInformando] = useState(false) // a janela do imprevisto
  const [proposta, setProposta] = useState<api.Proposta | null>(null)
  const [enviada, setEnviada] = useState('') // a pergunta que espera resposta
  const pensando = enviada !== ''
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  const navegar = useNavigate()
  const jaAbriu = useRef(false) // em desenvolvimento o React repete os efeitos; o envio não pode repetir
  useEffect(() => {
    if (jaAbriu.current) return
    jaAbriu.current = true
    // O estado já foi lido acima; limpar evita que o texto volte ao recarregar.
    void navegar('.', { replace: true, state: null })
    if (estado?.enviar && estado.texto) void enviar(estado.texto)
  }, [])

  useEffect(() => {
    // Se o agente já respondeu com uma proposta, ela é mais nova do que esta busca.
    api.buscarProposta().then((pendente) => setProposta((atual) => atual ?? pendente), (e: Error) => setErro(e.message))
  }, [])

  // Leva a tela até a novidade.
  const fim = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (mensagens.length > 0 || pensando) fim.current?.scrollIntoView({ block: 'end' })
  }, [mensagens.length, pensando, proposta])

  // O campo se limpa sozinho ao enviar. Com erro, o texto volta para tentar de novo.
  async function enviar(pergunta: string) {
    const nova: api.Mensagem[] = [...mensagens, { autor: 'usuario', texto: pergunta }]
    setTexto('')
    setErro('')
    setAviso('')
    setEnviada(pergunta)
    try {
      const resposta = await api.conversar(ultimas(nova))
      // Só entra na conversa o que teve resposta.
      conversas.guardar(atualId, [{ autor: 'usuario', texto: pergunta }, { autor: 'assistente', texto: resposta.texto }])
      if (resposta.proposta) setProposta(resposta.proposta)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      setTexto(pergunta)
    } finally {
      setEnviada('')
    }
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

  const vazia = mensagens.length === 0 && !proposta && !pensando && !erro && !aviso

  return (
    <div className="conversa">
      <title>{`Agente | ${NOME_DO_APP}`}</title>
      {vazia ? (
        <div className="conversa-vazia">
          <VStack gap={2} align="center">
            <Icon icon={AudioLines} color="accent" />
            <Heading level={1} justify="center">Como posso te ajudar?</Heading>
          </VStack>
          <List hasDividers>
            {EXEMPLOS.map((exemplo) => (
              <ListItem
                key={exemplo} label={exemplo} onClick={() => setTexto(exemplo)}
                startContent={<Icon icon={CornerDownRight} color="secondary" />}
                endContent={<Icon icon={ArrowUpRight} color="secondary" />}
              />
            ))}
          </List>
        </div>
      ) : (
        <VStack gap={4}>
          <Heading level={1} className="so-leitor">Agente</Heading>
          {(mensagens.length > 0 || pensando) && (
            <ChatMessageList align="top">
              {mensagens.map((mensagem, i) => (
                <ChatMessage key={i} sender={mensagem.autor === 'usuario' ? 'user' : 'assistant'}>
                  <ChatMessageBubble variant={mensagem.autor === 'usuario' ? 'filled' : 'ghost'}>{mensagem.texto}</ChatMessageBubble>
                </ChatMessage>
              ))}
              {pensando && (
                <ChatMessage sender="user">
                  <ChatMessageBubble>{enviada}</ChatMessageBubble>
                </ChatMessage>
              )}
            </ChatMessageList>
          )}

          {pensando && (
            <HStack gap={2} align="center" role="status">
              <Spinner size="sm" />
              <Text color="secondary">O agente está pensando. Pode levar até 30 segundos.</Text>
            </HStack>
          )}

          {proposta && !pensando && (
            <>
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
              <HStack gap={2} wrap="wrap">
                {AJUSTES.map(({ rotulo, pedido }) => (
                  <Button key={rotulo} size="lg" label={rotulo} onClick={() => setTexto(pedido)} />
                ))}
              </HStack>
            </>
          )}

          <Aviso tipo="error" texto={erro} acao={<Button size="sm" label="Editar as metas manualmente" href="/metas" />} />
          <Aviso tipo="success" texto={aviso} acao={<Button size="sm" label="Ver o início" href="/" />} />
          <div ref={fim} className="conversa-fim" />
        </VStack>
      )}

      <div className="conversa-campo">
        <CampoAgente
          texto={texto} aoMudar={setTexto} ocupado={pensando}
          aoEnviar={(mensagem) => void enviar(mensagem)} aoInformarImprevisto={() => setInformando(true)}
        />
      </div>

      {informando && (
        <JanelaImprevisto aoFechar={() => setInformando(false)} aoRegistrar={(pedido) => void enviar(pedido)} />
      )}
    </div>
  )
}

// Tocar em um exemplo ou ajuste só preenche o campo: dá para completar antes de enviar.
const EXEMPLOS = ['Monte um plano para esta semana', 'Quero mais prática e menos teoria', 'Não cabe tudo. O que priorizar?']
const AJUSTES = [
  { rotulo: 'Mais prática', pedido: 'Refaça a proposta com mais prática.' },
  { rotulo: 'Menos horas', pedido: 'Refaça a proposta com menos horas no total.' },
  { rotulo: 'Trocar um dia', pedido: 'Refaça a proposta sem estudo neste dia: ' },
]

// O servidor aceita até 10 mensagens, começando por uma do usuário.
function ultimas(conversa: api.Mensagem[]) {
  const recentes = conversa.slice(-10)
  return recentes[0]?.autor === 'assistente' ? recentes.slice(1) : recentes
}
