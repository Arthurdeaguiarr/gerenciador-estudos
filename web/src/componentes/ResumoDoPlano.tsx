import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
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
    <Card padding={4} role="region" aria-label="Plano da semana">
      <VStack gap={3}>
        <HStack justify="between" align="center" gap={2}>
          <VStack gap={1}>
            <Text type="supporting">Plano da semana</Text>
            <Text size="xl" weight="semibold">{duracao(total)}</Text>
          </VStack>
          <Button size="lg" label={horarios.length > 0 ? 'Alterar horários' : 'Informar horários'} href="/configuracao" />
        </HStack>
        <ProgressBar
          label={`${porcentagem}% de prática${perfil ? ` (você quer ${perfil.percentualPratica}%)` : ''}`}
          value={porcentagem} max={100}
        />
        <Text type="supporting" hasTabularNumbers>
          {horarios.length > 0 ? horarios.map(descrever).join(' · ') : 'Informe quando você pode estudar para distribuir as metas.'}
        </Text>
      </VStack>
    </Card>
  )
}

function descrever({ diaSemana, inicioMinuto, fimMinuto }: Horario) {
  return `${DIAS[diaSemana - 1]}, ${paraTexto(inicioMinuto)} às ${paraTexto(fimMinuto)}`
}
