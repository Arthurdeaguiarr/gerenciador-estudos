import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { buscarDisponibilidade, salvarDisponibilidade, type Horario } from '../api/disponibilidade'
import { DIAS } from '../datas'
import { fimParaMinutos, paraMinutos, paraTexto } from '../horas'
import { Aviso } from './Aviso'
import { CampoHora } from './CamposDeTempo'
import { erroSe, Formulario } from './Formulario'
import { Carregando, Secao } from './Pagina'

// Na tela, os horários ficam como texto, do jeito que o campo de hora usa.
// A chave só serve para o React saber qual linha é qual.
type Linha = { chave: string; diaSemana: number; inicio: string; fim: string }

function paraLinha(horario: Horario): Linha {
  return {
    chave: crypto.randomUUID(),
    diaSemana: horario.diaSemana,
    inicio: paraTexto(horario.inicioMinuto),
    fim: paraTexto(horario.fimMinuto),
  }
}

function paraHorario(linha: Linha): Horario {
  return {
    diaSemana: linha.diaSemana,
    inicioMinuto: paraMinutos(linha.inicio),
    fimMinuto: fimParaMinutos(linha.fim),
  }
}

export function FormularioHorarios() {
  const [linhas, setLinhas] = useState<Linha[]>()
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    buscarDisponibilidade().then(
      (horarios) => setLinhas(horarios.map(paraLinha)),
      (e: Error) => setErro(e.message),
    )
  }, [])

  if (!linhas) return <Carregando erro={erro} />

  function mudar(novas: Linha[]) {
    setLinhas(novas)
    setAviso('')
  }

  function alterar(chave: string, mudanca: Partial<Linha>) {
    mudar(linhas!.map((linha) => (linha.chave === chave ? { ...linha, ...mudanca } : linha)))
  }

  async function salvar() {
    setAviso('')
    const salvos = await salvarDisponibilidade(linhas!.map(paraHorario))
    setLinhas(salvos.map(paraLinha))
    setAviso('Horários salvos.')
  }

  return (
    <Secao titulo="Horários de estudo">
      <Text as="p" color="secondary">Quando você pode estudar. Estes horários se repetem toda semana.</Text>

      <Formulario
        textoBotao="Salvar horários"
        valido={linhas.every((linha) => linha.inicio && linha.fim)}
        aoEnviar={salvar}
      >
        {(tentou) =>
          DIAS.map((nome, i) => {
            const diaSemana = i + 1
            return (
              <VStack key={nome} gap={2} role="group" aria-label={nome}>
                {i > 0 && <Divider />}
                <HStack justify="between" align="center">
                  <Text weight="semibold">{nome}</Text>
                  <Button
                    variant="ghost" size="sm" label={`Adicionar horário: ${nome}`} icon={<Icon icon={Plus} />}
                    onClick={() => mudar([...linhas, { chave: crypto.randomUUID(), diaSemana, inicio: '', fim: '' }])}
                  >
                    Adicionar
                  </Button>
                </HStack>
                {linhas
                  .filter((linha) => linha.diaSemana === diaSemana)
                  .map((linha) => (
                    <HStack key={linha.chave} gap={2} align="end">
                      <CampoHora
                        rotulo="Início" valor={linha.inicio}
                        aoMudar={(inicio) => alterar(linha.chave, { inicio })}
                        erro={erroSe(tentou && !linha.inicio, 'Informe a hora.')}
                      />
                      <CampoHora
                        rotulo="Fim" valor={linha.fim}
                        aoMudar={(fim) => alterar(linha.chave, { fim })}
                        erro={erroSe(tentou && !linha.fim, 'Informe a hora.')}
                      />
                      <IconButton
                        variant="ghost" icon={<Icon icon={X} />}
                        label={`Remover ${nome}, ${linha.inicio} às ${linha.fim}`}
                        onClick={() => mudar(linhas.filter((outra) => outra !== linha))}
                      />
                    </HStack>
                  ))}
              </VStack>
            )
          })
        }
      </Formulario>
      <Aviso tipo="success" texto={aviso} />
    </Secao>
  )
}
