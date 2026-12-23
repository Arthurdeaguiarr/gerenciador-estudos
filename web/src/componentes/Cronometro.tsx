import { useEffect, useState } from 'react'
import { Play, Square } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Materia } from '../api/materias'
import * as api from '../api/sessoes'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { primeiraAtividade, SeletorAtividade } from './SeletorAtividade'

type Props = {
  materias: Materia[]
  emAndamento: api.Sessao | null
  executar: (acao: () => Promise<unknown>) => Promise<void>
}

// O tempo fica no servidor: fechar a página não para o cronômetro.
export function Cronometro({ materias, emAndamento, executar }: Props) {
  const [atividadeId, setAtividadeId] = useState(primeiraAtividade(materias))
  const { erro, enviando, enviar } = useEnvio()

  return (
    <Card padding={6}>
      <VStack gap={4} maxWidth={480}>
        {emAndamento ? (
          <>
            <VStack gap={1}>
              <Heading level={2}>Estudando agora</Heading>
              <Text color="secondary">{emAndamento.materia}: {emAndamento.atividade}</Text>
            </VStack>
            <Relogio inicio={emAndamento.inicio} />
            <HStack>
              <Button
                variant="primary" label="Encerrar" icon={<Icon icon={Square} />} isLoading={enviando}
                onClick={() => enviar(() => executar(() => api.encerrarSessao(emAndamento.id)))}
              />
            </HStack>
          </>
        ) : (
          <>
            <Heading level={2}>Cronômetro</Heading>
            <SeletorAtividade materias={materias} valor={atividadeId} aoMudar={setAtividadeId} />
            <HStack>
              <Button
                variant="primary" label="Iniciar" icon={<Icon icon={Play} />} isLoading={enviando}
                onClick={() => enviar(() => executar(() => api.iniciarCronometro(Number(atividadeId))))}
              />
            </HStack>
          </>
        )}
        <Aviso tipo="error" texto={erro} />
      </VStack>
    </Card>
  )
}

function Relogio({ inicio }: { inicio: string }) {
  const [agora, setAgora] = useState(Date.now())

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(intervalo) // para de contar quando sai da tela
  }, [])

  const segundos = Math.max(0, Math.floor((agora - new Date(inicio).getTime()) / 1000))
  const partes = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60]
  return (
    <Text type="display-2" hasTabularNumbers role="timer" aria-label="Tempo de estudo">
      {partes.map((n) => String(n).padStart(2, '0')).join(':')}
    </Text>
  )
}
