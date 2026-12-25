import { Plus } from 'lucide-react'
import { ChatComposer, ChatDictationButton, useChatDictation } from '@astryxdesign/core/Chat'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'

const LIMITE = 2000 // o mesmo do servidor

type Props = {
  texto: string
  aoMudar: (texto: string) => void
  aoEnviar: (texto: string) => void
  aoInformarImprevisto: () => void
  ocupado?: boolean
}

// O campo de escrever para o agente, usado no início e na conversa.
export function CampoAgente({ texto, aoMudar, aoEnviar, aoInformarImprevisto, ocupado }: Props) {
  // O reconhecimento de voz é do navegador. O texto entra no campo para ser revisado.
  const ditado = useChatDictation({
    lang: 'pt-BR',
    onResult: (falado) => aoMudar(`${texto} ${falado}`.trim()),
  })

  return (
    <ChatComposer
      value={texto}
      onChange={aoMudar}
      onSubmit={(mensagem) => {
        if (mensagem.length <= LIMITE) aoEnviar(mensagem)
        // O Astryx limpa o campo logo depois de enviar. Aqui o texto volta, para ser encurtado.
        else queueMicrotask(() => aoMudar(mensagem))
      }}
      isDisabled={ocupado}
      placeholder="Escreva para o agente"
      status={texto.length > LIMITE ? { type: 'error', message: `Use até ${LIMITE} caracteres.` } : undefined}
      footerActions={
        <HStack gap={1}>
          <IconButton size="lg" variant="ghost" icon={<Icon icon={Plus} />} label="Adicionar imprevisto" onClick={aoInformarImprevisto} />
          {ditado.isSupported && <ChatDictationButton dictation={ditado} label="Ditar" />}
        </HStack>
      }
    />
  )
}
