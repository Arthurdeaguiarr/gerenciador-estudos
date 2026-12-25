import { useEffect, useRef, useState } from 'react'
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
import { ABAS_DO_PROGRESSO, Carregando, Pagina } from '../componentes/Pagina'
import { nomeDoTipo } from '../componentes/SeletorTipo'
import { diaEMes, hojeEmBrasilia, inicioDaSemana, nomeDoDia, paraLocal, somarDias } from '../datas'
import { duracao } from '../horas'
import { useEnvio } from '../useEnvio'

type Lista = Awaited<ReturnType<typeof api.listarSessoes>> & { semana: string }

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
    setErro('')
    api.listarSessoes(semana).then(
      (resposta) => atual && setLista({ ...resposta, semana }),
      (e: Error) => atual && setErro(e.message),
    )
    return () => {
      atual = false
    }
  }, [semana])

  // Guarda a semana escolhida agora, para a resposta de uma anterior não tomar o lugar dela.
  const escolhida = useRef(semana)
  escolhida.current = semana

  async function executar(acao: () => Promise<unknown>) {
    await acao()
    const resposta = await api.listarSessoes(semana)
    if (escolhida.current === semana) setLista({ ...resposta, semana })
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

  const cabecalho = { titulo: 'Progresso', descricao: 'Cronômetro e histórico', abas: ABAS_DO_PROGRESSO }
  if (!lista || !materias) {
    return <Pagina {...cabecalho}><Carregando erro={erroAoCarregar} /></Pagina>
  }

  const ativas = materias.filter((materia) => !materia.arquivadaEm)
  // Quem inicia e encerra sem querer não precisa ver uma linha de 0min.
  // Ao trocar de semana, as sessões da anterior somem até as novas chegarem.
  const daSemana = lista.semana === semana ? lista.sessoes : []
  const visiveis = daSemana.filter((sessao) => sessao.minutos)
  const ocultas = daSemana.some((sessao) => sessao.fim && !sessao.minutos)
  const dias = [...new Set(visiveis.map(diaDa))] // na ordem da lista, sem repetir
  const temAtividade = ativas.some((materia) => materia.atividades.length > 0)

  return (
    <Pagina
      {...cabecalho}
      acoes={temAtividade && (
        <Button size="lg" label="Registrar estudo passado" icon={<Icon icon={Plus} />} onClick={() => setAberta('nova')} />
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

      <HStack justify="between" align="center">
        <Heading level={3} accessibilityLevel={2}>{diaEMes(semana)} a {diaEMes(somarDias(semana, 6))}</Heading>
        <HStack gap={1}>
          <IconButton
            size="lg" variant="ghost" icon={<Icon icon={ChevronLeft} />} label="Semana anterior"
            onClick={() => setSemana(somarDias(semana, -7))}
          />
          <IconButton
            size="lg" variant="ghost" icon={<Icon icon={ChevronRight} />} label="Semana seguinte"
            isDisabled={semana >= semanaAtual} onClick={() => setSemana(somarDias(semana, 7))}
          />
        </HStack>
      </HStack>
      <Aviso tipo="error" texto={erro} />
      {lista.semana !== semana && <Carregando erro={erroAoCarregar} />}
      {lista.semana === semana && visiveis.length === 0 && <Text as="p" color="secondary">Nenhuma sessão nesta semana.</Text>}
      {dias.map((dia) => {
        const doDia = visiveis.filter((sessao) => diaDa(sessao) === dia)
        const total = doDia.reduce((soma, sessao) => soma + (sessao.minutos ?? 0), 0)
        return (
          <Card key={dia} padding={4}>
            <VStack gap={2}>
              <HStack justify="between" align="center" gap={2}>
                <Heading level={4} accessibilityLevel={3}>{nomeDoDia(dia)}</Heading>
                <Text type="supporting" hasTabularNumbers>{duracao(total)}</Text>
              </HStack>
              <List hasDividers>
                {doDia.map((sessao) => (
                  <ListItem
                    key={sessao.id}
                    label={sessao.materia}
                    description={`${descreverHorario(sessao)}, ${sessao.atividade}, ${nomeDoTipo(sessao.tipo).toLowerCase()}`}
                    endContent={
                      <HStack gap={1}>
                        <IconButton size="lg" variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar sessão de ${sessao.atividade}`} onClick={() => setAberta(sessao)} />
                        <IconButton size="lg" variant="ghost" icon={<Icon icon={Trash2} />} label={`Excluir sessão de ${sessao.atividade}`} onClick={() => excluir(sessao)} />
                      </HStack>
                    }
                  />
                ))}
              </List>
            </VStack>
          </Card>
        )
      })}
      {ocultas && <Text type="supporting">Sessões com menos de 1 minuto ficam ocultas.</Text>}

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
