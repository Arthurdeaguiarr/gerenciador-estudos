import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Proposta } from '../api/agente'
import { diaEMes, nomeDoDia, somarDias } from '../datas'
import { duracao, paraTexto } from '../horas'
import { nomeDoTipo } from './SeletorTipo'

type Props = {
  proposta: Proposta
  aoConfirmar: () => Promise<unknown>
  aoRecusar: () => Promise<unknown>
}

const PRIMEIROS = 3 // quantos horários aparecem antes de "Ver todos"

export function CartaoProposta({ proposta, aoConfirmar, aoRecusar }: Props) {
  const [ocupado, setOcupado] = useState<'confirmar' | 'recusar' | null>(null)
  const [todos, setTodos] = useState(false)

  async function rodar(qual: 'confirmar' | 'recusar', acao: () => Promise<unknown>) {
    setOcupado(qual)
    await acao()
    setOcupado(null)
  }

  const teoria = proposta.metas.reduce((soma, meta) => soma + meta.minutosTeoria, 0)
  const pratica = proposta.metas.reduce((soma, meta) => soma + meta.minutosPratica, 0)
  const blocos = proposta.metas
    .flatMap((meta) => meta.blocos.map((bloco) => ({ ...bloco, materia: meta.materia })))
    .sort((a, b) => a.data.localeCompare(b.data) || a.inicioMinuto - b.inicioMinuto)
  const visiveis = todos ? blocos : blocos.slice(0, PRIMEIROS)
  const saemDoPlano = proposta.metas.some((meta) => meta.minutosTeoria + meta.minutosPratica === 0)

  return (
    <>
      <VStack gap={1}>
        <Heading level={2}>Seu plano cabe na semana</Heading>
        <Text as="p" color="secondary">{proposta.resumo}</Text>
      </VStack>
      <Card padding={4} role="region" aria-label="Proposta do agente">
        <VStack gap={3}>
          <HStack justify="between" align="center" gap={2}>
            <Text weight="semibold">
              Proposta de {diaEMes(proposta.semanaInicio)} a {diaEMes(somarDias(proposta.semanaInicio, 6))}
            </Text>
            <Text type="supporting" hasTabularNumbers>{duracao(teoria + pratica)} no total</Text>
          </HStack>
          <HStack gap={6}>
            <Total nome="Teoria" minutos={teoria} />
            <Total nome="Prática" minutos={pratica} />
          </HStack>

          {/* Com uma matéria só, os totais acima já dizem tudo. */}
          {(proposta.metas.length > 1 || saemDoPlano) && (
            <VStack gap={1}>
              {proposta.metas.map((meta) => (
                <Text key={meta.materiaId} as="p" type="supporting">
                  {meta.materia}:{' '}
                  {meta.minutosTeoria + meta.minutosPratica === 0
                    ? 'sai do plano desta semana'
                    : `${duracao(meta.minutosTeoria)} de teoria e ${duracao(meta.minutosPratica)} de prática`}
                </Text>
              ))}
            </VStack>
          )}

          {blocos.length > 0 && (
            <List hasDividers>
              {visiveis.map((bloco) => (
                <ListItem
                  key={`${bloco.data}-${bloco.inicioMinuto}`}
                  label={nomeDoDia(bloco.data)}
                  description={`${bloco.materia}, ${nomeDoTipo(bloco.tipo).toLowerCase()}`}
                  endContent={
                    <Text type="supporting" hasTabularNumbers>{paraTexto(bloco.inicioMinuto)} às {paraTexto(bloco.fimMinuto)}</Text>
                  }
                />
              ))}
            </List>
          )}
          {blocos.length > PRIMEIROS && (
            <HStack>
              <Button
                size="sm" variant="ghost" aria-expanded={todos} onClick={() => setTodos(!todos)}
                label={todos ? 'Ver menos' : `Ver todos os ${blocos.length} horários`}
              />
            </HStack>
          )}

          <HStack gap={2} wrap="wrap">
            <Button
              size="lg" variant="primary" label="Confirmar plano"
              isLoading={ocupado === 'confirmar'} isDisabled={ocupado === 'recusar'}
              onClick={() => rodar('confirmar', aoConfirmar)}
            />
            <Button
              size="lg" label="Recusar" isLoading={ocupado === 'recusar'} isDisabled={ocupado === 'confirmar'}
              onClick={() => rodar('recusar', aoRecusar)}
            />
          </HStack>
          <Text type="supporting">Nada muda até você confirmar.</Text>
        </VStack>
      </Card>
    </>
  )
}

function Total({ nome, minutos }: { nome: string; minutos: number }) {
  return (
    <VStack gap={1}>
      <Text type="supporting">{nome}</Text>
      <Text size="xl" weight="semibold">{duracao(minutos)}</Text>
    </VStack>
  )
}
