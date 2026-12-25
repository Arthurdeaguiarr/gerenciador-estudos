import { useState } from 'react'
import { Archive, Pencil, Plus, Trash2 } from 'lucide-react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import * as api from '../api/materias'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { FormularioAtividade } from './FormularioAtividade'
import { FormularioNome } from './FormularioNome'
import { Janela } from './Janela'
import { nomeDoTipo } from './SeletorTipo'

type Props = {
  materia: api.Materia
  executar: (acao: () => Promise<unknown>) => Promise<void> // faz a chamada e recarrega a lista
}

export function CartaoMateria({ materia, executar }: Props) {
  // O que está aberto na janela: o nome, uma atividade nova, uma existente ou nada.
  const [aberto, setAberto] = useState<'nome' | 'nova' | api.Atividade | null>(null)
  const { erro, enviar } = useEnvio()
  const confirmacao = useImperativeAlertDialog()
  const fechar = () => setAberto(null)

  // Salva e só fecha a janela se deu certo; com erro, o formulário mostra a mensagem.
  async function salvar(acao: () => Promise<unknown>) {
    await executar(acao)
    fechar()
  }

  function excluir(atividade: api.Atividade) {
    confirmacao.show({
      title: `Excluir a atividade "${atividade.nome}"?`,
      description: 'Atividades com sessões registradas não podem ser excluídas.',
      actionLabel: 'Excluir',
      cancelLabel: 'Cancelar',
      onAction: () => {
        confirmacao.hide()
        void enviar(() => executar(() => api.excluirAtividade(atividade.id)))
      },
    })
  }

  return (
    <>
      <Card role="region" aria-label={materia.nome} padding={4} height="100%">
        <VStack gap={3}>
          <HStack gap={2} justify="between" align="center">
            <Heading level={3} accessibilityLevel={2}>{materia.nome}</Heading>
            <HStack gap={1}>
              <IconButton size="lg" variant="ghost" icon={<Icon icon={Pencil} />} label={`Renomear ${materia.nome}`} onClick={() => setAberto('nome')} />
              <IconButton
                size="lg" variant="ghost" icon={<Icon icon={Archive} />} label={`Arquivar ${materia.nome}`}
                onClick={() => enviar(() => executar(() => api.atualizarMateria(materia.id, { arquivada: true })))}
              />
            </HStack>
          </HStack>
          <Aviso tipo="error" texto={erro} />

          {materia.atividades.length === 0 ? (
            <Text as="p" color="secondary">Adicione uma atividade para poder registrar estudo.</Text>
          ) : (
            <List hasDividers>
              {materia.atividades.map((atividade) => (
                <ListItem
                  key={atividade.id}
                  label={atividade.nome}
                  description={nomeDoTipo(atividade.tipo)}
                  endContent={
                    <HStack gap={1}>
                      <IconButton size="lg" variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar ${atividade.nome}`} onClick={() => setAberto(atividade)} />
                      <IconButton size="lg" variant="ghost" icon={<Icon icon={Trash2} />} label={`Excluir ${atividade.nome}`} onClick={() => excluir(atividade)} />
                    </HStack>
                  }
                />
              ))}
            </List>
          )}
          <HStack>
            <Button
              size="lg" icon={<Icon icon={Plus} />} label={`Adicionar atividade em ${materia.nome}`}
              onClick={() => setAberto('nova')}
            >
              Adicionar atividade
            </Button>
          </HStack>
        </VStack>
      </Card>

      {aberto === 'nome' && (
        <Janela titulo="Renomear matéria" aoFechar={fechar}>
          <FormularioNome
            rotulo="Nome" textoBotao="Salvar" inicial={materia.nome} aoCancelar={fechar}
            aoSalvar={(nome) => salvar(() => api.atualizarMateria(materia.id, { nome }))}
          />
        </Janela>
      )}
      {aberto === 'nova' && (
        <Janela titulo="Nova atividade" descricao={materia.nome} aoFechar={fechar}>
          <FormularioAtividade aoCancelar={fechar} aoSalvar={(dados) => salvar(() => api.criarAtividade(materia.id, dados))} />
        </Janela>
      )}
      {aberto !== null && typeof aberto === 'object' && (
        <Janela titulo="Editar atividade" descricao={materia.nome} aoFechar={fechar}>
          <FormularioAtividade
            atividade={aberto} aoCancelar={fechar}
            aoSalvar={(dados) => salvar(() => api.atualizarAtividade(aberto.id, dados))}
          />
        </Janela>
      )}
      {confirmacao.element}
    </>
  )
}
