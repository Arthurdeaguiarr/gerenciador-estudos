import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Proposta } from '../api/agente'
import { diaEMes, somarDias } from '../datas'
import { duracao } from '../horas'
import { ListaBlocos } from './ListaBlocos'

type Props = {
  proposta: Proposta
  aoConfirmar: () => Promise<unknown>
  aoRecusar: () => Promise<unknown>
}

export function CartaoProposta({ proposta, aoConfirmar, aoRecusar }: Props) {
  const [ocupado, setOcupado] = useState<'confirmar' | 'recusar' | null>(null)

  async function rodar(qual: 'confirmar' | 'recusar', acao: () => Promise<unknown>) {
    setOcupado(qual)
    await acao()
    setOcupado(null)
  }

  return (
    <Card padding={5} role="region" aria-label="Proposta do agente">
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>
            Proposta para {diaEMes(proposta.semanaInicio)} a {diaEMes(somarDias(proposta.semanaInicio, 6))}
          </Heading>
          <Text as="p">{proposta.resumo}</Text>
        </VStack>

        {proposta.metas.map((meta) => (
          <VStack key={meta.materiaId} gap={1}>
            <Heading level={3}>{meta.materia}</Heading>
            <Text as="p" color="secondary">
              {meta.minutosTeoria + meta.minutosPratica === 0
                ? 'Sai do plano desta semana.'
                : `${duracao(meta.minutosTeoria)} de teoria e ${duracao(meta.minutosPratica)} de prática`}
            </Text>
            {meta.blocos.length > 0 && <ListaBlocos blocos={meta.blocos} />}
          </VStack>
        ))}

        <Text as="p" color="secondary">Nada muda até você confirmar. Para ajustar, escreva o que quer diferente.</Text>
        <HStack gap={2} wrap="wrap">
          <Button
            variant="primary" label="Confirmar plano" isLoading={ocupado === 'confirmar'} isDisabled={ocupado === 'recusar'}
            onClick={() => rodar('confirmar', aoConfirmar)}
          />
          <Button
            label="Recusar" isLoading={ocupado === 'recusar'} isDisabled={ocupado === 'confirmar'}
            onClick={() => rodar('recusar', aoRecusar)}
          />
        </HStack>
      </VStack>
    </Card>
  )
}
