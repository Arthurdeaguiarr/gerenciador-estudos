import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Horario } from '../api/disponibilidade'
import type { Meta } from '../api/metas'
import type { Perfil } from '../api/perfil'
import { DIAS } from '../datas'
import { duracao, paraTexto } from '../horas'

type Props = { metas: Meta[]; horarios: Horario[]; perfil: Perfil | null }

// O resumo no topo das metas: quanto foi planejado e em quais horários dá para estudar.
export function ResumoDoPlano({ metas, horarios, perfil }: Props) {
  const pratica = metas.reduce((soma, meta) => soma + meta.minutosPratica, 0)
  const total = metas.reduce((soma, meta) => soma + meta.minutosTeoria, pratica)
  const porcentagem = total > 0 ? Math.round((pratica / total) * 100) : 0

  return (
    <Card padding={6}>
      <Grid columns={{ minWidth: 260, max: 2 }} gap={8}>
        <VStack gap={4}>
          <Heading level={2}>Plano da semana</Heading>
          <VStack>
            <Text type="display-2" weight="semibold" hasTabularNumbers>{duracao(total)}</Text>
            <Text color="secondary">somando todas as metas</Text>
          </VStack>
          <VStack gap={1}>
            <HStack justify="between" gap={2} wrap="wrap">
              <Text weight="semibold">{porcentagem}% de prática</Text>
              {perfil && <Text color="secondary">Você quer {perfil.percentualPratica}%</Text>}
            </HStack>
            <ProgressBar label="Parte do plano que é prática" isLabelHidden value={porcentagem} max={100} />
          </VStack>
        </VStack>

        <VStack gap={4}>
          <HStack justify="between" align="center" gap={2} wrap="wrap">
            <Heading level={2}>Seus horários</Heading>
            {horarios.length > 0 && <Button size="sm" label="Alterar horários" href="/configuracao" />}
          </HStack>
          {horarios.length > 0 ? (
            <HorariosPorDia horarios={horarios} />
          ) : (
            <VStack gap={3}>
              <Text as="p" color="secondary">Informe quando você pode estudar para distribuir as metas.</Text>
              <HStack><Button label="Informar horários" href="/configuracao" /></HStack>
            </VStack>
          )}
        </VStack>
      </Grid>
    </Card>
  )
}

// Uma linha por dia. Um dia com dois horários mostra os dois, um embaixo do outro.
function HorariosPorDia({ horarios }: { horarios: Horario[] }) {
  return (
    <VStack gap={2}>
      {DIAS.map((nome, i) => {
        const doDia = horarios.filter((horario) => horario.diaSemana === i + 1)
        if (doDia.length === 0) return null
        return (
          <HStack key={nome} justify="between" gap={2}>
            <Text color="secondary">{nome}</Text>
            <VStack align="end">
              {doDia.map((horario) => (
                <Text key={horario.inicioMinuto} hasTabularNumbers>
                  {paraTexto(horario.inicioMinuto)} às {paraTexto(horario.fimMinuto)}
                </Text>
              ))}
            </VStack>
          </HStack>
        )
      })}
    </VStack>
  )
}
