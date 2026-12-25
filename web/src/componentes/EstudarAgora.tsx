import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Play } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { iniciarCronometro, type Sessao } from '../api/sessoes'
import { paraLocal } from '../datas'
import type { Sugestao } from '../sugestao'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { nomeDoTipo } from './SeletorTipo'

// Um toque inicia o cronômetro na atividade sugerida. Se ele já está rodando, leva até ele.
export function EstudarAgora({ sugestao, emAndamento }: { sugestao?: Sugestao; emAndamento: Sessao | null }) {
  const navegar = useNavigate()
  const { erro, enviando, enviar } = useEnvio()

  if (emAndamento) {
    return (
      <Cartao
        legenda="Estudando agora" titulo={emAndamento.materia}
        detalhe={`${emAndamento.atividade}, desde ${paraLocal(emAndamento.inicio).slice(11)}`}
        acao={<Button size="lg" variant="primary" label="Ver cronômetro" href="/sessoes" />}
      />
    )
  }
  if (!sugestao) {
    return (
      <Cartao
        legenda="Estudar agora" titulo="Nenhuma atividade ainda" detalhe="Adicione uma a uma matéria para começar."
        acao={<Button size="lg" variant="primary" label="Adicionar" href="/materias" />}
      />
    )
  }
  return (
    <>
      <Cartao
        legenda="Estudar agora" titulo={sugestao.materia}
        detalhe={`${sugestao.nome}, ${nomeDoTipo(sugestao.tipo).toLowerCase()}`}
        acao={
          <Button
            size="lg" variant="primary" label="Iniciar" icon={<Icon icon={Play} />} isLoading={enviando}
            onClick={() => enviar(async () => {
              await iniciarCronometro(sugestao.id)
              void navegar('/sessoes')
            })}
          />
        }
      />
      <Aviso tipo="error" texto={erro} />
    </>
  )
}

function Cartao({ legenda, titulo, detalhe, acao }: { legenda: string; titulo: string; detalhe: string; acao: ReactNode }) {
  return (
    <Card padding={4}>
      <HStack gap={3} justify="between" align="center">
        <VStack gap={1}>
          <Text type="supporting">{legenda}</Text>
          <Heading level={2} maxLines={2}>{titulo}</Heading>
          <Text type="supporting">{detalhe}</Text>
        </VStack>
        <div style={{ flexShrink: 0 }}>{acao}</div>
      </HStack>
    </Card>
  )
}
