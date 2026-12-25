import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { Horario } from '../api/disponibilidade'
import type { TipoAtividade } from '../api/materias'
import type { DadosBloco, Meta } from '../api/metas'
import { hojeEmBrasilia, nomeDoDia, paraLocal, somarDias } from '../datas'
import { fimParaMinutos, paraMinutos, paraTexto } from '../horas'
import { CampoHora } from './CamposDeTempo'
import { erroSe, Formulario } from './Formulario'
import { SeletorTipo } from './SeletorTipo'

type Linha = { chave: string; data: string; inicio: string; fim: string; tipo: TipoAtividade }

type Props = {
  meta: Meta
  semanaInicio: string
  horarios: Horario[]
  aoSalvar: (blocos: DadosBloco[]) => Promise<unknown>
  aoFechar: () => void
}

// Edita só os blocos futuros. Os que já começaram ficam como estão no servidor.
export function EditorBlocos({ meta, semanaInicio, horarios, aoSalvar, aoFechar }: Props) {
  const hoje = hojeEmBrasilia()
  const dias = [0, 1, 2, 3, 4, 5, 6]
    .map((i) => somarDias(semanaInicio, i))
    .filter((dia) => dia >= hoje)

  // Sem nenhum horário marcado, a janela já abre com uma sugestão.
  const [linhas, setLinhas] = useState<Linha[]>(() => {
    const futuros = meta.blocos
      .filter((bloco) => bloco.futuro)
      .map((bloco) => ({
        chave: crypto.randomUUID(),
        data: bloco.data,
        inicio: paraTexto(bloco.inicioMinuto),
        fim: paraTexto(bloco.fimMinuto),
        tipo: bloco.tipo,
      }))
    return futuros.length > 0 ? futuros : [novaLinha([])]
  })

  function alterar(chave: string, mudanca: Partial<Linha>) {
    setLinhas(linhas.map((linha) => (linha.chave === chave ? { ...linha, ...mudanca } : linha)))
  }

  // Sugere o primeiro horário da grade em um dia que ainda não está na lista. O servidor
  // confere ao salvar se ele está livre: outra meta pode já ocupar o mesmo horário.
  function novaLinha(atuais: Linha[]): Linha {
    const agora = paraMinutos(paraLocal(new Date()).slice(11))
    const tipo = meta.minutosTeoria > 0 ? 'TEORIA' : 'PRATICA'
    for (const data of dias) {
      const diaSemana = new Date(`${data}T00:00:00Z`).getUTCDay() + 1
      const horario = horarios.find((h) => h.diaSemana === diaSemana && (data > hoje || h.inicioMinuto > agora))
      if (horario && !atuais.some((linha) => linha.data === data)) {
        return { chave: crypto.randomUUID(), data, inicio: paraTexto(horario.inicioMinuto), fim: paraTexto(horario.fimMinuto), tipo }
      }
    }
    return { chave: crypto.randomUUID(), data: dias[0]!, inicio: '', fim: '', tipo }
  }

  function salvar() {
    return aoSalvar(
      linhas.map((linha) => ({
        data: linha.data,
        inicioMinuto: paraMinutos(linha.inicio),
        fimMinuto: fimParaMinutos(linha.fim),
        tipo: linha.tipo,
      })),
    )
  }

  return (
    <Formulario
      textoBotao="Salvar"
      valido={linhas.every((linha) => linha.inicio && linha.fim)}
      aoEnviar={salvar}
      aoCancelar={aoFechar}
    >
      {(tentou) => (
        <>
          {linhas.length === 0 && <Text as="p" color="secondary">Nenhum horário marcado.</Text>}
          {linhas.map((linha, i) => (
            <VStack key={linha.chave} gap={2} role="group" aria-label={`Horário ${i + 1}`}>
              {i > 0 && <Divider />}
              <HStack gap={2} align="end">
                <Selector
                  label="Dia" value={linha.data} width="100%"
                  onChange={(data) => alterar(linha.chave, { data: data ?? linha.data })}
                  options={dias.map((dia) => ({ value: dia, label: nomeDoDia(dia) }))}
                />
                <IconButton
                  size="lg" variant="ghost" icon={<Icon icon={X} />} label={`Remover horário ${i + 1}`}
                  onClick={() => setLinhas(linhas.filter((outra) => outra !== linha))}
                />
              </HStack>
              <HStack gap={2}>
                <CampoHora
                  rotulo="Das" valor={linha.inicio} aoMudar={(inicio) => alterar(linha.chave, { inicio })}
                  erro={erroSe(tentou && !linha.inicio, 'Informe a hora.')}
                />
                <CampoHora
                  rotulo="Até" valor={linha.fim} aoMudar={(fim) => alterar(linha.chave, { fim })}
                  erro={erroSe(tentou && !linha.fim, 'Informe a hora.')}
                />
              </HStack>
              <SeletorTipo valor={linha.tipo} aoMudar={(tipo) => alterar(linha.chave, { tipo })} />
            </VStack>
          ))}
          <HStack>
            <Button size="sm" icon={<Icon icon={Plus} />} label="Adicionar horário" onClick={() => setLinhas([...linhas, novaLinha(linhas)])} />
          </HStack>
        </>
      )}
    </Formulario>
  )
}
