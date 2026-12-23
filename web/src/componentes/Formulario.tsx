import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { HStack } from '@astryxdesign/core/HStack'
import { VStack } from '@astryxdesign/core/VStack'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'

type Props = {
  valido: boolean // false = não envia e mostra os erros dos campos
  textoBotao: string
  variante?: 'primary' | 'destructive'
  aoEnviar: () => Promise<unknown> // se falhar, a mensagem aparece aqui mesmo
  aoCancelar?: () => void
  // Recebe "tentou": os erros só aparecem depois da primeira tentativa de envio.
  children: (tentou: boolean) => ReactNode
}

// O que todo formulário tem em comum: envio, carregamento e mensagem de erro.
export function Formulario({ valido, textoBotao, variante = 'primary', aoEnviar, aoCancelar, children }: Props) {
  const { erro, enviando, enviar } = useEnvio()
  const [tentou, setTentou] = useState(false)

  async function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault() // sem isto, o navegador recarregaria a página
    if (enviando) return
    const formulario = evento.currentTarget
    // Um campo também pode se marcar como inválido sozinho, como a hora "25:00".
    // Nesse caso ele ainda guarda o valor anterior, que não pode ser enviado.
    if (!valido || formulario.querySelector('[aria-invalid="true"]')) {
      setTentou(true)
      // Espera a tela mostrar os erros e leva o foco ao primeiro campo com problema.
      requestAnimationFrame(() => {
        formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    if (await enviar(aoEnviar)) setTentou(false)
  }

  return (
    <form onSubmit={submeter} noValidate>
      <VStack gap={4}>
        <FormLayout>{children(tentou)}</FormLayout>
        <Aviso tipo="error" texto={erro} />
        <HStack gap={2} wrap="wrap">
          <Button type="submit" variant={variante} label={textoBotao} isLoading={enviando} />
          {aoCancelar && <Button variant="ghost" label="Cancelar" onClick={aoCancelar} />}
        </HStack>
      </VStack>
    </form>
  )
}

// Para a propriedade "status" dos campos: mostra a mensagem quando há um problema.
export function erroSe(problema: boolean, mensagem = 'Preencha este campo.') {
  return problema ? { type: 'error' as const, message: mensagem } : undefined
}
