import { useEffect, useState } from 'react'
import { Pencil, Plus, X } from 'lucide-react'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { List, ListItem } from '@astryxdesign/core/List'
import { VStack } from '@astryxdesign/core/VStack'
import { buscarDisponibilidade, salvarDisponibilidade, type Horario } from '../api/disponibilidade'
import { DIAS } from '../datas'
import '../estilos/destaques.css'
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
  const [abertos, setAbertos] = useState<number[]>([]) // os dias com os campos à mostra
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
    setAbertos([])
    setAviso('Horários salvos.')
  }

  function adicionar(diaSemana: number) {
    setAbertos([...abertos, diaSemana])
    mudar([...linhas!, { chave: crypto.randomUUID(), diaSemana, inicio: '', fim: '' }])
  }

  return (
    <Secao titulo="Horários de estudo">
      <Formulario
        textoBotao="Salvar horários"
        valido={linhas.every((linha) => linha.inicio && linha.fim)}
        aoEnviar={salvar}
      >
        {(tentou) => (
          <List hasDividers>
            {DIAS.map((nome, i) => {
              const diaSemana = i + 1
              const doDia = linhas.filter((linha) => linha.diaSemana === diaSemana)
              const aberto = abertos.includes(diaSemana)
              return (
                <ListItem
                  key={nome}
                  label={nome}
                  description={
                    doDia.length === 0 ? undefined : aberto ? (
                      <VStack gap={2} role="group" aria-label={nome}>
                        {doDia.map((linha) => (
                          <div key={linha.chave} className="horario">
                            <CampoHora
                              rotulo="Das" valor={linha.inicio}
                              aoMudar={(inicio) => alterar(linha.chave, { inicio })}
                              erro={erroSe(tentou && !linha.inicio, 'Informe a hora.')}
                            />
                            <CampoHora
                              rotulo="Até" valor={linha.fim}
                              aoMudar={(fim) => alterar(linha.chave, { fim })}
                              erro={erroSe(tentou && !linha.fim, 'Informe a hora.')}
                            />
                            <IconButton
                              size="lg" variant="ghost" icon={<Icon icon={X} />}
                              label={`Remover ${nome}, ${linha.inicio} às ${linha.fim}`}
                              onClick={() => mudar(linhas.filter((outra) => outra !== linha))}
                            />
                          </div>
                        ))}
                      </VStack>
                    ) : (
                      doDia.map((linha) => `${linha.inicio} às ${linha.fim}`).join(', ')
                    )
                  }
                  align={aberto && doDia.length > 0 ? 'start' : 'center'}
                  endContent={
                    <HStack gap={1}>
                      {doDia.length > 0 && !aberto && (
                        <IconButton
                          size="lg" variant="ghost" icon={<Icon icon={Pencil} />} label={`Editar horários: ${nome}`}
                          onClick={() => setAbertos([...abertos, diaSemana])}
                        />
                      )}
                      <IconButton
                        size="lg" variant="ghost" icon={<Icon icon={Plus} />} label={`Adicionar horário: ${nome}`}
                        onClick={() => adicionar(diaSemana)}
                      />
                    </HStack>
                  }
                />
              )
            })}
          </List>
        )}
      </Formulario>
      <Aviso tipo="success" texto={aviso} />
    </Secao>
  )
}
