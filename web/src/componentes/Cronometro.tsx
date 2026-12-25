import { useEffect, useState } from 'react'
import { ArrowLeft, Play, Square } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Materia } from '../api/materias'
import * as api from '../api/sessoes'
import '../estilos/destaques.css'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { primeiraAtividade, SeletorAtividade } from './SeletorAtividade'
import { nomeDoTipo } from './SeletorTipo'

type Props = {
  materias: Materia[]
  emAndamento: api.Sessao | null
  executar: (acao: () => Promise<unknown>) => Promise<void>
}

// O tempo fica no servidor: fechar a página não para o cronômetro.
export function Cronometro({ materias, emAndamento, executar }: Props) {
  const [atividadeId, setAtividadeId] = useState(primeiraAtividade(materias))
  const { erro, enviando, enviar } = useEnvio()

  // Modo foco: a tela inteira só com o que está sendo estudado, o tempo e o botão de encerrar.
  if (emAndamento) {
    return (
      <section className="foco" aria-label="Cronômetro">
        <div className="foco-voltar">
          <IconButton size="lg" variant="ghost" icon={<Icon icon={ArrowLeft} />} label="Voltar ao início sem parar o cronômetro" href="/" />
        </div>
        <Heading level={2} accessibilityLevel={1}>Estudando agora</Heading>
        <Text type="supporting">
          {emAndamento.materia}: {emAndamento.atividade}, {nomeDoTipo(emAndamento.tipo).toLowerCase()}
        </Text>
        <Relogio inicio={emAndamento.inicio} />
        <Button
          variant="primary" size="lg" label="Encerrar" icon={<Icon icon={Square} />} isLoading={enviando}
          onClick={() => enviar(() => executar(() => api.encerrarSessao(emAndamento.id)))}
        />
        <Aviso tipo="error" texto={erro} />
      </section>
    )
  }

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <SeletorAtividade rotulo="O que você vai estudar agora?" materias={materias} valor={atividadeId} aoMudar={setAtividadeId} />
        <HStack>
          <Button
            variant="primary" size="lg" label="Iniciar" icon={<Icon icon={Play} />} isLoading={enviando}
            onClick={() => enviar(() => executar(() => api.iniciarCronometro(Number(atividadeId))))}
          />
        </HStack>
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
    <div className="foco-relogio" role="timer" aria-label="Tempo de estudo">
      {partes.map((n) => String(n).padStart(2, '0')).join(':')}
    </div>
  )
}
