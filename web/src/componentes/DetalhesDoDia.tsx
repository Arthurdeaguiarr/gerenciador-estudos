import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Sessao } from '../api/sessoes'
import { diaEMes, hojeEmBrasilia, nomeDoDia, paraLocal } from '../datas'
import { duracao, paraTexto } from '../horas'
import type { BlocoDaAgenda } from './AgendaSemana'
import { perdido } from './ListaBlocos'
import { nomeDoTipo } from './SeletorTipo'

type Props = {
  dia: string
  sessoes: Sessao[] // da semana
  blocos: BlocoDaAgenda[] // da semana
  proximo?: BlocoDaAgenda // o próximo horário marcado, de qualquer dia
}

// O que foi estudado e o que está planejado no dia escolhido no calendário.
export function DetalhesDoDia({ dia, sessoes, blocos, proximo }: Props) {
  const hoje = hojeEmBrasilia()
  const feitas = sessoes
    .filter((sessao) => paraLocal(sessao.inicio).startsWith(dia))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
  const marcados = blocos.filter((bloco) => bloco.data === dia)
  const vazio = feitas.length + marcados.length === 0

  return (
    <VStack gap={4} aria-live="polite">
      <Heading level={2}>{dia === hoje ? `Hoje, ${diaEMes(dia)}` : nomeDoDia(dia)}</Heading>

      {vazio && (
        <Text as="p" color="secondary">
          {dia < hoje ? 'Nenhum estudo registrado neste dia.' : 'Nenhum horário marcado neste dia.'}
        </Text>
      )}
      {feitas.length > 0 && (
        <Parte titulo="Estudado">
          {feitas.map((sessao) => (
            <Linha
              key={sessao.id} nome={sessao.materia} detalhe={sessao.atividade}
              lado={<Text hasTabularNumbers>{duracao(sessao.minutos ?? 0)}</Text>}
            />
          ))}
        </Parte>
      )}
      {marcados.length > 0 && (
        <Parte titulo="Planejado">
          {marcados.map((bloco) => (
            <Linha
              key={bloco.id} nome={bloco.materia}
              detalhe={`${paraTexto(bloco.inicioMinuto)} às ${paraTexto(bloco.fimMinuto)}, ${nomeDoTipo(bloco.tipo).toLowerCase()}`}
              lado={perdido(bloco) && <Token size="sm" color="orange" label="Horário perdido" />}
            />
          ))}
        </Parte>
      )}
      {dia === hoje && proximo && proximo.data !== hoje && (
        <Parte titulo="Próximo estudo">
          <Linha
            nome={proximo.materia}
            detalhe={`${nomeDoDia(proximo.data)}, ${paraTexto(proximo.inicioMinuto)} às ${paraTexto(proximo.fimMinuto)}`}
          />
        </Parte>
      )}

      <HStack gap={2} wrap="wrap">
        {dia === hoje && <Button variant="primary" label="Registrar estudo" href="/sessoes" />}
        {dia === hoje && !proximo && <Button label="Distribuir as metas" href="/metas" />}
        {dia < hoje && <Button label="Ver as sessões" href="/sessoes" />}
        {dia > hoje && <Button label="Planejar horários" href="/metas" />}
      </HStack>
    </VStack>
  )
}

function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <VStack gap={2}>
      <Text type="supporting">{titulo}</Text>
      {children}
    </VStack>
  )
}

function Linha({ nome, detalhe, lado }: { nome: string; detalhe: string; lado?: ReactNode }) {
  return (
    <HStack justify="between" align="center" gap={2}>
      <VStack>
        <Text weight="semibold">{nome}</Text>
        <Text type="supporting" hasTabularNumbers>{detalhe}</Text>
      </VStack>
      {lado}
    </HStack>
  )
}
