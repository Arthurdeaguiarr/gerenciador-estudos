import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/VStack'
import * as api from '../api/disponibilidade'
import { diaEMes, hojeEmBrasilia, nomeDoDia } from '../datas'
import { fimParaMinutos, paraMinutos, paraTexto } from '../horas'
import { useEnvio } from '../useEnvio'
import { Aviso } from './Aviso'
import { CampoData, CampoHora } from './CamposDeTempo'
import { erroSe, Formulario } from './Formulario'

type Props = {
  aoRegistrar: (pedido: string) => void // o pedido que vai para o agente depois de salvar
  aoCancelar: () => void
}

export function FormularioImprevisto({ aoRegistrar, aoCancelar }: Props) {
  const [imprevistos, setImprevistos] = useState<api.Imprevisto[]>([])
  const [data, setData] = useState('')
  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')
  const { erro, enviando, enviar } = useEnvio()

  useEffect(() => {
    void enviar(async () => setImprevistos(await api.listarImprevistos()))
  }, [])

  async function registrar() {
    await api.criarImprevisto({ data, inicioMinuto: paraMinutos(inicio), fimMinuto: fimParaMinutos(fim) })
    aoRegistrar(`Tive um imprevisto e perdi o horário de ${diaEMes(data)}, das ${inicio} às ${fim}. Refaça meu plano.`)
  }

  function liberar(id: number) {
    return enviar(async () => {
      await api.excluirImprevisto(id)
      setImprevistos(await api.listarImprevistos())
    })
  }

  return (
    <VStack gap={5}>
      <Formulario
        textoBotao="Replanejar"
        valido={data !== '' && inicio !== '' && fim !== ''}
        aoEnviar={registrar}
        aoCancelar={aoCancelar}
      >
        {(tentou) => (
          <>
            <CampoData rotulo="Dia" valor={data} aoMudar={setData} minimo={hojeEmBrasilia()} erro={erroSe(tentou && !data, 'Informe o dia.')} />
            <HStack gap={2}>
              <CampoHora rotulo="Das" valor={inicio} aoMudar={setInicio} erro={erroSe(tentou && !inicio, 'Informe a hora.')} />
              <CampoHora rotulo="Até" valor={fim} aoMudar={setFim} erro={erroSe(tentou && !fim, 'Informe a hora.')} />
            </HStack>
          </>
        )}
      </Formulario>

      <Aviso tipo="error" texto={erro} />
      {imprevistos.length > 0 && (
        <VStack gap={1}>
          <Heading level={4} accessibilityLevel={3}>Horários já perdidos</Heading>
          <List hasDividers density="compact">
            {imprevistos.map((imprevisto) => {
              const texto = `${nomeDoDia(imprevisto.data)}, ${paraTexto(imprevisto.inicioMinuto)} às ${paraTexto(imprevisto.fimMinuto)}`
              return (
                <ListItem
                  key={imprevisto.id}
                  label={texto}
                  endContent={
                    <Button size="sm" label={`Liberar ${texto}`} isDisabled={enviando} onClick={() => liberar(imprevisto.id)}>
                      Liberar
                    </Button>
                  }
                />
              )
            })}
          </List>
        </VStack>
      )}
    </VStack>
  )
}
