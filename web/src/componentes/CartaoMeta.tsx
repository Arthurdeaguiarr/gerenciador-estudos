import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { Horario } from '../api/disponibilidade'
import type { TipoAtividade } from '../api/materias'
import * as api from '../api/metas'
import { duracao } from '../horas'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { EditorBlocos } from './EditorBlocos'
import { FormularioMeta } from './FormularioMeta'
import { Janela } from './Janela'
import { ListaBlocos } from './ListaBlocos'

type Props = {
  meta: api.Meta
  semanaInicio: string
  horarios: Horario[] // a grade semanal, para sugerir um horário
  executar: (acao: () => Promise<unknown>) => Promise<void> // faz a chamada e recarrega a semana
}

export function CartaoMeta({ meta, semanaInicio, horarios, executar }: Props) {
  const [aberto, setAberto] = useState<'meta' | 'horarios' | null>(null)
  const { erro, enviar } = useEnvio()
  const confirmacao = useImperativeAlertDialog()
  const fechar = () => setAberto(null)

  function distribuido(tipo: TipoAtividade) {
    return meta.blocos
      .filter((bloco) => bloco.tipo === tipo)
      .reduce((soma, bloco) => soma + bloco.fimMinuto - bloco.inicioMinuto, 0)
  }

  async function salvar(acao: () => Promise<unknown>) {
    await executar(acao)
    fechar()
  }

  function excluir() {
    confirmacao.show({
      title: `Excluir a meta de ${meta.materia}?`,
      description: 'Os horários marcados para ela também saem do plano. As sessões registradas ficam.',
      actionLabel: 'Excluir',
      cancelLabel: 'Cancelar',
      onAction: () => {
        confirmacao.hide()
        void enviar(() => executar(() => api.excluirMeta(meta.id)))
      },
    })
  }

  return (
    <>
      <Card role="region" aria-label={meta.materia} padding={4} height="100%">
        <VStack gap={3}>
          <HStack gap={2} justify="between" align="center">
            <Heading level={3} accessibilityLevel={2}>{meta.materia}</Heading>
            <HStack gap={1}>
              <IconButton size="lg" variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar meta de ${meta.materia}`} onClick={() => setAberto('meta')} />
              <IconButton size="lg" variant="ghost" icon={<Icon icon={Trash2} />} label={`Excluir meta de ${meta.materia}`} onClick={excluir} />
            </HStack>
          </HStack>
          <Aviso tipo="error" texto={erro} />
          <Marcado nome="Teoria" marcado={distribuido('TEORIA')} planejado={meta.minutosTeoria} />
          <Marcado nome="Prática" marcado={distribuido('PRATICA')} planejado={meta.minutosPratica} />
          <Realizado meta={meta} />
          {meta.blocos.length > 0 && <ListaBlocos blocos={meta.blocos} />}
          <HStack>
            <Button size="lg" label={`Distribuir ${meta.materia} nos horários`} onClick={() => setAberto('horarios')}>
              Distribuir nos horários
            </Button>
          </HStack>
        </VStack>
      </Card>

      {aberto === 'meta' && (
        <Janela titulo="Editar meta" descricao={meta.materia} aoFechar={fechar}>
          <FormularioMeta minutos={meta} aoCancelar={fechar} aoSalvar={(minutos) => salvar(() => api.atualizarMeta(meta.id, minutos))} />
        </Janela>
      )}
      {aberto === 'horarios' && (
        <Janela titulo="Distribuir nos horários" descricao="Escolha quando estudar esta meta." aoFechar={fechar}>
          <EditorBlocos
            meta={meta} semanaInicio={semanaInicio} horarios={horarios} aoFechar={fechar}
            aoSalvar={(blocos) => salvar(() => api.salvarBlocos(meta.id, blocos))}
          />
        </Janela>
      )}
      {confirmacao.element}
    </>
  )
}

// Quanto da meta já tem dia e hora no plano.
function Marcado({ nome, marcado, planejado }: { nome: string; marcado: number; planejado: number }) {
  if (planejado === 0) return null
  return (
    <ProgressBar
      label={`${nome}: ${duracao(marcado)} de ${duracao(planejado)} com horário`}
      value={Math.min(marcado, planejado)} max={planejado}
    />
  )
}

// Quanto já foi estudado. Quem decide se a meta foi alcançada é o servidor.
function Realizado({ meta }: { meta: api.Meta }) {
  const total = meta.minutosTeoria + meta.minutosPratica
  return (
    <HStack gap={2} justify="between" align="center" wrap="wrap">
      <Text type="supporting" hasTabularNumbers>
        Estudado: {duracao(meta.realizadoTeoria + meta.realizadoPratica)} de {duracao(total)}{' '}
        ({duracao(meta.realizadoTeoria)} de teoria, {duracao(meta.realizadoPratica)} de prática)
      </Text>
      {meta.alcancada && <Token size="sm" color="green" label="Alcançada" />}
    </HStack>
  )
}
