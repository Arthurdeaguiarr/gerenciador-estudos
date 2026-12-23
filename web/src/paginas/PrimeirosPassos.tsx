import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Circle, CircleCheck } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { buscarProposta } from '../api/agente'
import type { Usuario } from '../api/auth'
import { buscarDisponibilidade } from '../api/disponibilidade'
import { listarMaterias } from '../api/materias'
import { buscarSemana } from '../api/metas'
import { concluirConfiguracao, type Perfil } from '../api/perfil'
import { Aviso } from '../componentes/Aviso'
import { Carregando, Pagina } from '../componentes/Pagina'
import { useEnvio } from '../useEnvio'
import { hojeEmBrasilia, inicioDaSemana, somarDias } from '../datas'

type Props = { usuario: Usuario; perfil: Perfil | null; aoConcluir: (perfil: Perfil) => void }

export function PrimeirosPassos({ usuario, perfil, aoConcluir }: Props) {
  const [feito, setFeito] = useState<{ horarios: boolean; materias: boolean; metas: boolean; proposta: boolean }>()
  const [erroAoCarregar, setErro] = useState('')
  const { erro, enviando, enviar } = useEnvio()
  const navegar = useNavigate()

  // O que falta vem dos dados salvos, então dá para parar e continuar outro dia.
  useEffect(() => {
    const semana = inicioDaSemana(hojeEmBrasilia())
    Promise.all([
      buscarDisponibilidade(),
      listarMaterias(),
      buscarSemana(semana),
      buscarSemana(somarDias(semana, 7)),
      buscarProposta(),
    ]).then(
      ([horarios, materias, atual, proxima, proposta]) =>
        setFeito({
          horarios: horarios.length > 0,
          materias: materias.some((materia) => !materia.arquivadaEm),
          metas: atual.metas.length + proxima.metas.length > 0,
          proposta: proposta !== null,
        }),
      (e: Error) => setErro(e.message),
    )
  }, [])

  if (!feito) return <Pagina titulo={`Olá, ${usuario.nome}`}><Carregando erro={erroAoCarregar} /></Pagina>

  const passos = [
    { texto: 'Conte seu objetivo', rota: '/configuracao', pronto: perfil !== null },
    { texto: 'Informe seus horários de estudo', rota: '/configuracao', pronto: feito.horarios },
    { texto: 'Adicione suas matérias', rota: '/materias', pronto: feito.materias },
    { texto: 'Crie as metas da semana', rota: '/metas', pronto: feito.metas },
  ]
  const proximo = passos.find((passo) => !passo.pronto)
  // Com objetivo, horários e matérias, o agente já consegue montar as metas.
  const podePedirPlano = proximo?.rota === '/metas'

  // Um botão principal por vez: o que fazer agora.
  let acao
  if (feito.proposta) {
    acao = <Button variant="primary" label="Ver a proposta do agente" href="/agente" />
  } else if (podePedirPlano) {
    acao = (
      <>
        <Button
          variant="primary" label="Pedir um plano ao agente"
          onClick={() => navegar('/agente', { state: { texto: 'Monte meu primeiro plano de estudos.' } })}
        />
        <Button label="Criar as metas eu mesmo" href="/metas" />
      </>
    )
  } else if (proximo) {
    acao = <Button variant="primary" label={proximo.texto} href={proximo.rota} />
  } else {
    acao = (
      <Button
        variant="primary" label="Concluir e abrir o painel" isLoading={enviando}
        onClick={() => enviar(async () => aoConcluir(await concluirConfiguracao()))}
      />
    )
  }

  return (
    <Pagina titulo={`Olá, ${usuario.nome}`} descricao="Quatro passos para montar seu plano de estudos." largura={640}>
      <VStack gap={5}>
        <List hasDividers edge="flush">
          {passos.map((passo) => (
            <ListItem
              key={passo.texto}
              label={passo.texto}
              href={passo.rota}
              startContent={<Icon icon={passo.pronto ? CircleCheck : Circle} color={passo.pronto ? 'accent' : 'secondary'} />}
              endContent={<Text type="supporting">{passo.pronto ? 'Pronto' : 'Falta fazer'}</Text>}
            />
          ))}
        </List>
        {feito.proposta && <Text as="p">O agente já fez uma proposta. Confirme para liberar o painel.</Text>}
        <Aviso tipo="error" texto={erro} />
        <HStack gap={2} wrap="wrap">{acao}</HStack>
      </VStack>
    </Pagina>
  )
}
