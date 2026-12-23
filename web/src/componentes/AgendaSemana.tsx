import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Bloco } from '../api/metas'
import { diaEMes, DIAS, hojeEmBrasilia, somarDias } from '../datas'
import { paraTexto } from '../horas'
import { ListaBlocos, perdido } from './ListaBlocos'
import { nomeDoTipo } from './SeletorTipo'

export type BlocoDaAgenda = Bloco & { materia: string }

// No computador, sete colunas, uma por dia. No celular, uma lista em ordem.
export function AgendaSemana({ inicio, blocos }: { inicio: string; blocos: BlocoDaAgenda[] }) {
  const cabemSeteColunas = useMediaQuery('(min-width: 1024px)')
  const hoje = hojeEmBrasilia()

  if (!cabemSeteColunas) {
    const restantes = blocos.filter((bloco) => bloco.data >= hoje)
    if (restantes.length === 0) return <Text as="p" color="secondary">Nenhum horário marcado até sábado.</Text>
    return <ListaBlocos blocos={restantes} />
  }

  return (
    <Grid columns={7} gap={2} role="list">
      {DIAS.map((nome, i) => {
        const dia = somarDias(inicio, i)
        const doDia = blocos.filter((bloco) => bloco.data === dia)
        return (
          <VStack key={dia} gap={2} role="listitem" aria-label={`${nome}, ${diaEMes(dia)}`}>
            <VStack>
              <Text weight="semibold" color={dia === hoje ? 'accent' : 'primary'}>{dia === hoje ? 'Hoje' : nome}</Text>
              <Text type="supporting" hasTabularNumbers>{diaEMes(dia)}</Text>
            </VStack>
            {doDia.length === 0 && dia >= hoje && <Text type="supporting">Livre</Text>}
            {doDia.map((bloco) => <CartaoBloco key={bloco.id} bloco={bloco} />)}
          </VStack>
        )
      })}
    </Grid>
  )
}

// Prática tem fundo colorido e teoria, só a borda. O tipo também aparece escrito,
// para não depender da cor.
function CartaoBloco({ bloco }: { bloco: BlocoDaAgenda }) {
  const pratica = bloco.tipo === 'PRATICA'
  return (
    <Card padding={2} style={pratica ? { background: 'var(--color-accent-muted)' } : undefined}>
      <VStack gap={0.5}>
        <Text type="supporting" color="primary" hasTabularNumbers>
          {paraTexto(bloco.inicioMinuto)} às {paraTexto(bloco.fimMinuto)}
        </Text>
        <Text weight="semibold" maxLines={2}>{bloco.materia}</Text>
        <Text type="supporting" color="primary">{nomeDoTipo(bloco.tipo)}</Text>
        {perdido(bloco) && <Token size="sm" color="orange" label="Horário perdido" />}
      </VStack>
    </Card>
  )
}
