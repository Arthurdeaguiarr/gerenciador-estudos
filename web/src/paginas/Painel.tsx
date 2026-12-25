import { useEffect, useState } from 'react'
import { CalendarX2 } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Usuario } from '../api/auth'
import { listarMaterias, type Materia } from '../api/materias'
import * as api from '../api/metas'
import { listarSessoes, type Sessao } from '../api/sessoes'
import { Aviso } from '../componentes/Aviso'
import { CampoAgente } from '../componentes/CampoAgente'
import { DetalhesDoDia, type BlocoDaAgenda } from '../componentes/DetalhesDoDia'
import { DiasDaSemana } from '../componentes/DiasDaSemana'
import { EstudarAgora } from '../componentes/EstudarAgora'
import { JanelaImprevisto } from '../componentes/JanelaImprevisto'
import { Carregando, Pagina } from '../componentes/Pagina'
import { dataPorExtenso, hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'
import { duracao } from '../horas'
import { faltaNaMeta, sugerirAtividade } from '../sugestao'

type Dados = {
  semana: api.Semana
  historico: Awaited<ReturnType<typeof api.buscarHistorico>>
  materias: Materia[]
  sessoes: Sessao[] // desta semana
  anteriores: Sessao[] // da semana passada
  emAndamento: Sessao | null
}
type Props = { usuario: Usuario; aoConversar: (texto: string, enviar: boolean) => void }

export function Painel({ usuario, aoConversar }: Props) {
  const inicio = inicioDaSemana(hojeEmBrasilia())
  const [dia, setDia] = useState(hojeEmBrasilia()) // o escolhido no calendário
  const [dados, setDados] = useState<Dados>()
  const [erro, setErro] = useState('')
  const [texto, setTexto] = useState('')
  const [informando, setInformando] = useState(false) // a janela do imprevisto

  useEffect(() => {
    Promise.all([
      api.prepararSemana(inicio),
      api.buscarHistorico(),
      listarMaterias(),
      listarSessoes(inicio),
      listarSessoes(somarDias(inicio, -7)),
    ]).then(
      ([semana, historico, materias, atual, passada]) =>
        setDados({
          semana, historico, materias,
          sessoes: atual.sessoes, anteriores: passada.sessoes, emAndamento: atual.emAndamento,
        }),
      (e: Error) => setErro(e.message),
    )
  }, [inicio])

  const titulo = `Olá, ${usuario.nome}`
  const descricao = dataPorExtenso(hojeEmBrasilia())
  if (!dados) {
    return <Pagina titulo={titulo} descricao={descricao}><Carregando erro={erro} /></Pagina>
  }

  const { semana, historico, materias, sessoes, anteriores, emAndamento } = dados
  const blocos: BlocoDaAgenda[] = semana.metas
    .flatMap((meta) => meta.blocos.map((bloco) => ({ ...bloco, materia: meta.materia })))
    .sort((a, b) => a.data.localeCompare(b.data) || a.inicioMinuto - b.inicioMinuto)
  const sugestao = sugerirAtividade(materias, semana.metas, [...sessoes, ...anteriores])
  const [ultima] = historico.semanas
  const ficouFaltando = ultima?.inicio === somarDias(inicio, -7) && ultima.alcancadas < ultima.metas

  return (
    <Pagina
      titulo={titulo}
      descricao={descricao}
      acoes={<Button size="lg" label="Surgiu um imprevisto" icon={<Icon icon={CalendarX2} />} onClick={() => setInformando(true)} />}
    >
      <Text as="p" type="large" weight="normal">{fraseDaSemana(semana.metas, sugestao?.materia)}</Text>

      {ficouFaltando && (
        <Aviso
          tipo="info"
          texto={`Na semana passada, você alcançou ${ultima.alcancadas} de ${ultima.metas} metas.`}
          acao={
            <Button
              size="sm" label="Pedir um ajuste ao agente"
              onClick={() => aoConversar('Não cumpri todas as metas da semana passada. Sugira um plano mais realista para a próxima semana.', false)}
            />
          }
        />
      )}

      <EstudarAgora sugestao={sugestao} emAndamento={emAndamento} />

      <Card padding={4}>
        <VStack gap={3}>
          <DiasDaSemana inicio={inicio} sessoes={sessoes} escolhido={dia} aoEscolher={setDia} />
          <ProgressoDaSemana semana={semana} />
          <DetalhesDoDia dia={dia} sessoes={sessoes} blocos={blocos} />
        </VStack>
      </Card>

      <CampoAgente
        texto={texto} aoMudar={setTexto} aoEnviar={(mensagem) => aoConversar(mensagem, true)}
        aoInformarImprevisto={() => setInformando(true)}
      />

      {informando && (
        <JanelaImprevisto aoFechar={() => setInformando(false)} aoRegistrar={(pedido) => aoConversar(pedido, true)} />
      )}
    </Pagina>
  )
}

function fraseDaSemana(metas: api.Meta[], materia?: string) {
  if (metas.length === 0) return 'Você ainda não tem metas nesta semana.'
  const falta = metas.reduce((soma, meta) => soma + faltaNaMeta(meta), 0)
  if (falta === 0) return 'Você alcançou todas as metas da semana.'
  const comeco = materia ? ` Comece por ${materia}.` : ''
  return `Faltam ${duracao(falta)} para sua meta da semana.${comeco}`
}

function ProgressoDaSemana({ semana }: { semana: api.Semana }) {
  const planejado = semana.metas.reduce((soma, meta) => soma + meta.minutosTeoria + meta.minutosPratica, 0)
  const realizado = [...semana.metas, ...semana.semMeta].reduce(
    (soma, item) => soma + item.realizadoTeoria + item.realizadoPratica,
    0,
  )
  if (planejado === 0) return <Text>Semana: {duracao(realizado)} de estudo</Text>
  return (
    <ProgressBar
      label={`Semana: ${duracao(realizado)} de ${duracao(planejado)}`}
      value={Math.min(realizado, planejado)} max={planejado}
    />
  )
}
