import { useState } from 'react'
import { CalendarPlus, Pencil, Trash2 } from 'lucide-react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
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
  executar: (acao: () => Promise<unknown>) => Promise<void> // faz a chamada e recarrega a semana
}

export function CartaoMeta({ meta, semanaInicio, executar }: Props) {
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
      <Card role="region" aria-label={meta.materia} padding={5} height="100%">
        <VStack gap={3}>
          <HStack gap={2} justify="between" align="center">
            <Heading level={2}>{meta.materia}</Heading>
            <HStack gap={1}>
              <IconButton variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar meta de ${meta.materia}`} onClick={() => setAberto('meta')} />
              <IconButton variant="ghost" icon={<Icon icon={Trash2} />} label={`Excluir meta de ${meta.materia}`} onClick={excluir} />
            </HStack>
          </HStack>
          <Aviso tipo="error" texto={erro} />
          <VStack gap={0.5}>
            <Text type="display-3" weight="semibold" hasTabularNumbers>{duracao(meta.minutosTeoria + meta.minutosPratica)}</Text>
            <Text type="supporting">planejadas para a semana</Text>
          </VStack>
          <Marcado nome="Teoria" marcado={distribuido('TEORIA')} planejado={meta.minutosTeoria} />
          <Marcado nome="Prática" marcado={distribuido('PRATICA')} planejado={meta.minutosPratica} />
          {meta.blocos.length > 0 && <ListaBlocos blocos={meta.blocos} />}
          <HStack>
            <Button
              size="sm" icon={<Icon icon={CalendarPlus} />} label={`Distribuir ${meta.materia} nos horários`}
              onClick={() => setAberto('horarios')}
            >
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
        <Janela titulo="Distribuir nos horários" descricao={meta.materia} aoFechar={fechar}>
          <EditorBlocos
            meta={meta} semanaInicio={semanaInicio} aoFechar={fechar}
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
    <VStack gap={1}>
      <Text type="supporting" hasTabularNumbers>{nome}: {duracao(marcado)} de {duracao(planejado)} com horário marcado</Text>
      <ProgressBar label={`${nome} com horário marcado`} isLabelHidden value={Math.min(marcado, planejado)} max={planejado} />
    </VStack>
  )
}
