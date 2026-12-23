import { useNavigate } from 'react-router'
import { Play } from 'lucide-react'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Materia } from '../api/materias'
import { iniciarCronometro, type Sessao } from '../api/sessoes'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { Secao } from './Pagina'
import { nomeDoTipo } from './SeletorTipo'

// Até três atividades, das estudadas há menos tempo para as demais. Um toque inicia o cronômetro.
export function ContinuarEstudando({ materias, sessoes }: { materias: Materia[]; sessoes: Sessao[] }) {
  const navegar = useNavigate()
  const { erro, enviando, enviar } = useEnvio()

  const ultimaVez = (atividadeId: number) =>
    sessoes.filter((s) => s.atividadeId === atividadeId).map((s) => s.inicio).sort().at(-1) ?? ''
  const atividades = materias
    .filter((materia) => !materia.arquivadaEm)
    .flatMap((materia) => materia.atividades.map((atividade) => ({ ...atividade, materia: materia.nome })))
    .sort((a, b) => ultimaVez(b.id).localeCompare(ultimaVez(a.id)))
    .slice(0, 3)
  if (atividades.length === 0) return null

  return (
    <Secao titulo="Continue estudando">
      <Aviso tipo="error" texto={erro} />
      <Grid columns={{ minWidth: 260, max: 3 }} gap={3}>
        {atividades.map((atividade) => (
          <Card key={atividade.id} padding={4} height="100%">
            <HStack gap={3} justify="between" align="center">
              <VStack gap={0.5}>
                <Text weight="semibold" maxLines={1}>{atividade.materia}</Text>
                <Text type="supporting" maxLines={2}>{atividade.nome}, {nomeDoTipo(atividade.tipo).toLowerCase()}</Text>
              </VStack>
              <IconButton
                variant="primary" icon={<Icon icon={Play} />} isDisabled={enviando}
                label={`Iniciar ${atividade.nome}, de ${atividade.materia}`}
                onClick={() => enviar(async () => {
                  await iniciarCronometro(atividade.id)
                  void navegar('/sessoes')
                })}
              />
            </HStack>
          </Card>
        ))}
      </Grid>
    </Secao>
  )
}
