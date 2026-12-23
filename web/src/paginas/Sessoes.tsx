import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useImperativeAlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/sessoes'
import { Aviso } from '../componentes/Aviso'
import { Cronometro } from '../componentes/Cronometro'
import { FormularioSessao } from '../componentes/FormularioSessao'
import { Janela } from '../componentes/Janela'
import { Carregando, Pagina, Secao } from '../componentes/Pagina'
import { nomeDoTipo } from '../componentes/SeletorTipo'
import { diaEMes, hojeEmBrasilia, inicioDaSemana, nomeDoDia, paraLocal, somarDias } from '../datas'
import { duracao } from '../horas'
import { useEnvio } from '../useEnvio'

type Lista = Awaited<ReturnType<typeof api.listarSessoes>>

export function Sessoes() {
  const semanaAtual = inicioDaSemana(hojeEmBrasilia())
  const [semana, setSemana] = useState(semanaAtual)
  const [materias, setMaterias] = useState<Materia[]>()
  const [lista, setLista] = useState<Lista>()
  const [aberta, setAberta] = useState<'nova' | api.Sessao | null>(null) // a janela do formulário
  const [erroAoCarregar, setErro] = useState('')
  const { erro, enviar } = useEnvio()
  const confirmacao = useImperativeAlertDialog()

  useEffect(() => {
    listarMaterias().then(setMaterias, (e: Error) => setErro(e.message))
  }, [])

  useEffect(() => {
    let atual = true // ignora a resposta se a semana já mudou
    api.listarSessoes(semana).then(
      (resposta) => atual && setLista(resposta),
      (e: Error) => atual && setErro(e.message),
    )
    return () => {
      atual = false
    }
  }, [semana])

  async function executar(acao: () => Promise<unknown>) {
    await acao()
    setLista(await api.listarSessoes(semana))
  }

  // Com erro, a janela continua aberta e o formulário mostra a mensagem.
  async function salvar(acao: () => Promise<unknown>) {
    await executar(acao)
    setAberta(null)
  }

  function excluir(sessao: api.Sessao) {
    confirmacao.show({
      title: `Excluir a sessão de ${sessao.atividade}?`,
      description: 'O tempo dela deixa de contar para a meta da semana.',
      actionLabel: 'Excluir',
      cancelLabel: 'Cancelar',
      onAction: () => {
        confirmacao.hide()
        void enviar(() => executar(() => api.excluirSessao(sessao.id)))
      },
    })
  }

  if (!lista || !materias) {
    return <Pagina titulo="Sessões de estudo"><Carregando erro={erroAoCarregar} /></Pagina>
  }

  const ativas = materias.filter((materia) => !materia.arquivadaEm)
  const dias = [...new Set(lista.sessoes.map(diaDa))] // na ordem da lista, sem repetir
  const temAtividade = ativas.some((materia) => materia.atividades.length > 0)

  return (
    <Pagina
      titulo="Sessões de estudo"
      acoes={temAtividade && (
        <Button label="Registrar estudo passado" icon={<Icon icon={Plus} />} onClick={() => setAberta('nova')} />
      )}
    >
      {temAtividade || lista.emAndamento ? (
        <Cronometro materias={ativas} emAndamento={lista.emAndamento} executar={executar} />
      ) : (
        <EmptyState
          headingLevel={2} title="Nada para estudar ainda"
          description="Adicione uma atividade a uma matéria para registrar estudo."
          actions={<Button variant="primary" label="Ir para matérias" href="/materias" />}
        />
      )}

      <Secao
        titulo={`${diaEMes(semana)} a ${diaEMes(somarDias(semana, 6))}`}
        acoes={
          <HStack gap={1}>
            <IconButton
              variant="ghost" icon={<Icon icon={ChevronLeft} />} label="Semana anterior"
              onClick={() => setSemana(somarDias(semana, -7))}
            />
            <IconButton
              variant="ghost" icon={<Icon icon={ChevronRight} />} label="Semana seguinte"
              isDisabled={semana >= semanaAtual} onClick={() => setSemana(somarDias(semana, 7))}
            />
          </HStack>
        }
      >
        <Aviso tipo="error" texto={erro || erroAoCarregar} />
        {lista.sessoes.length === 0 ? (
          <Text as="p" color="secondary">Nenhuma sessão nesta semana.</Text>
        ) : (
          <VStack gap={4}>
            {dias.map((dia) => {
              const doDia = lista.sessoes.filter((sessao) => diaDa(sessao) === dia)
              const total = doDia.reduce((soma, sessao) => soma + (sessao.minutos ?? 0), 0)
              return (
                <Card key={dia} padding={5}>
                  <VStack gap={2}>
                    <HStack justify="between" align="center" gap={2}>
                      <Heading level={3}>{nomeDoDia(dia)}</Heading>
                      <Text color="secondary" hasTabularNumbers>{duracao(total)}</Text>
                    </HStack>
                    <List hasDividers edge="flush">
                      {doDia.map((sessao) => (
                        <ListItem
                          key={sessao.id}
                          label={`${sessao.materia}: ${sessao.atividade}`}
                          description={
                            <Text type="supporting" hasTabularNumbers>
                              {descreverHorario(sessao)}, {duracao(sessao.minutos ?? 0)} de {nomeDoTipo(sessao.tipo).toLowerCase()}
                            </Text>
                          }
                          endContent={
                            <HStack gap={1}>
                              <IconButton variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar sessão de ${sessao.atividade}`} onClick={() => setAberta(sessao)} />
                              <IconButton variant="ghost" icon={<Icon icon={Trash2} />} label={`Excluir sessão de ${sessao.atividade}`} onClick={() => excluir(sessao)} />
                            </HStack>
                          }
                        />
                      ))}
                    </List>
                  </VStack>
                </Card>
              )
            })}
          </VStack>
        )}
      </Secao>

      {aberta === 'nova' && (
        <Janela titulo="Registrar estudo" aoFechar={() => setAberta(null)}>
          <FormularioSessao
            materias={ativas} aoCancelar={() => setAberta(null)}
            aoSalvar={(dados) => salvar(() => api.registrarSessao(dados))}
          />
        </Janela>
      )}
      {aberta !== null && aberta !== 'nova' && (
        <Janela titulo="Editar sessão" aoFechar={() => setAberta(null)}>
          <FormularioSessao
            materias={materias} // todas: a sessão pode ser de uma arquivada
            sessao={aberta} aoCancelar={() => setAberta(null)}
            aoSalvar={(dados) => salvar(() => api.atualizarSessao(aberta.id, dados))}
          />
        </Janela>
      )}
      {confirmacao.element}
    </Pagina>
  )
}

function diaDa(sessao: api.Sessao) {
  return paraLocal(sessao.inicio).slice(0, 10)
}

function descreverHorario(sessao: api.Sessao) {
  return [sessao.inicio, sessao.fim].map((instante) => instante && paraLocal(instante).slice(11)).join(' às ')
}
