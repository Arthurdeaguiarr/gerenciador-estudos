import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Bloco } from '../api/metas'
import type { Sessao } from '../api/sessoes'
import { DIAS, hojeEmBrasilia, paraLocal } from '../datas'
import { duracao, paraTexto } from '../horas'
import { perdido } from './ListaBlocos'
import { nomeDoTipo } from './SeletorTipo'

export type BlocoDaAgenda = Bloco & { materia: string }

type Props = {
  dia: string
  sessoes: Sessao[] // da semana
  blocos: BlocoDaAgenda[] // da semana
}

// O que foi estudado e o que está planejado no dia escolhido no calendário.
export function DetalhesDoDia({ dia, sessoes, blocos }: Props) {
  const hoje = hojeEmBrasilia()
  const nome = dia === hoje ? 'Hoje' : DIAS[new Date(`${dia}T00:00:00Z`).getUTCDay()]!
  const feitas = sessoes
    .filter((sessao) => paraLocal(sessao.inicio).startsWith(dia) && sessao.minutos)
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
  const marcados = blocos.filter((bloco) => bloco.data === dia)

  let resumo = `${nome}: ${feitas.length > 0 ? 'estudado' : ''}${feitas.length > 0 && marcados.length > 0 ? ' e ' : ''}${marcados.length > 0 ? 'planejado' : ''}`
  if (feitas.length + marcados.length === 0) resumo = dia < hoje ? `${nome} sem estudo` : `${nome} sem horário marcado`

  return (
    <VStack gap={2} aria-live="polite">
      {feitas.length + marcados.length > 0 && (
        <List hasDividers density="compact">
          {feitas.map((sessao) => (
            <ListItem
              key={`sessao-${sessao.id}`} label={sessao.materia} description={sessao.atividade}
              endContent={<Text type="supporting" hasTabularNumbers>{duracao(sessao.minutos ?? 0)} de estudo</Text>}
            />
          ))}
          {marcados.map((bloco) => (
            <ListItem
              key={`bloco-${bloco.id}`} label={bloco.materia} description={nomeDoTipo(bloco.tipo)}
              endContent={
                <VStack gap={1} align="end">
                  <Text type="supporting" hasTabularNumbers>{paraTexto(bloco.inicioMinuto)} às {paraTexto(bloco.fimMinuto)}</Text>
                  {perdido(bloco) && <Token size="sm" color="orange" label="Horário perdido" />}
                </VStack>
              }
            />
          ))}
        </List>
      )}
      <HStack justify="between" align="center" gap={2}>
        <Text type="supporting">{resumo}</Text>
        {dia < hoje ? (
          <Button size="lg" label="Ver as sessões" href="/sessoes" />
        ) : (
          <Button size="lg" label="Planejar horários" href="/metas" />
        )}
      </HStack>
    </VStack>
  )
}
