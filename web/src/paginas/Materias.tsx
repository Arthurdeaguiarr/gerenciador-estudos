import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { ErroApi } from '../api/cliente'
import * as api from '../api/materias'
import { CartaoMateria } from '../componentes/CartaoMateria'
import { FormularioNome } from '../componentes/FormularioNome'
import { Aviso } from '../componentes/Aviso'
import { Janela } from '../componentes/Janela'
import { Carregando, Pagina } from '../componentes/Pagina'
import { useEnvio } from '../useEnvio'

// Compara como o banco: sem diferenciar maiúsculas nem acentos.
function mesmoNome(a: string, b: string) {
  return a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0
}

export function Materias() {
  const [materias, setMaterias] = useState<api.Materia[]>()
  const [erroAoCarregar, setErroAoCarregar] = useState('')
  const [criando, setCriando] = useState(false)
  const [paraDesarquivar, setParaDesarquivar] = useState<api.Materia>()
  const { erro, enviar } = useEnvio()

  useEffect(() => {
    api.listarMaterias().then(setMaterias, (e: Error) => setErroAoCarregar(e.message))
  }, [])

  async function executar(acao: () => Promise<unknown>) {
    await acao()
    setMaterias(await api.listarMaterias())
  }

  async function criar(nome: string) {
    setParaDesarquivar(undefined)
    try {
      await executar(() => api.criarMateria(nome))
      setCriando(false)
    } catch (e) {
      if (e instanceof ErroApi && e.codigo === 'MATERIA_ARQUIVADA') {
        setParaDesarquivar(materias?.find((m) => m.arquivadaEm && mesmoNome(m.nome, nome)))
      }
      throw e // o formulário mostra a mensagem
    }
  }

  function desarquivar(materia: api.Materia) {
    return enviar(async () => {
      await executar(() => api.atualizarMateria(materia.id, { arquivada: false }))
      setCriando(false)
    })
  }

  function abrirNova() {
    setParaDesarquivar(undefined)
    setCriando(true)
  }

  const botaoNova = <Button variant="primary" label="Nova matéria" icon={<Icon icon={Plus} />} onClick={abrirNova} />
  const ativas = materias?.filter((materia) => !materia.arquivadaEm) ?? []
  const arquivadas = materias?.filter((materia) => materia.arquivadaEm) ?? []

  return (
    <Pagina titulo="Matérias" descricao="O que você estuda e as atividades de cada matéria." acoes={ativas.length > 0 && botaoNova}>
      <Aviso tipo="error" texto={erro} />
      {!materias && <Carregando erro={erroAoCarregar} />}
      {materias && ativas.length === 0 && (
        <EmptyState
          headingLevel={2} title="Nenhuma matéria ainda" actions={botaoNova}
          description="Adicione a primeira matéria ou curso que você está estudando."
        />
      )}

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        {ativas.map((materia) => (
          <CartaoMateria key={materia.id} materia={materia} executar={executar} />
        ))}
      </Grid>

      {arquivadas.length > 0 && (
        <Collapsible trigger={`Arquivadas (${arquivadas.length})`} defaultIsOpen={false}>
          <List hasDividers>
            {arquivadas.map((materia) => (
              <ListItem
                key={materia.id}
                label={materia.nome}
                endContent={
                  <Button size="sm" label={`Desarquivar ${materia.nome}`} onClick={() => desarquivar(materia)}>
                    Desarquivar
                  </Button>
                }
              />
            ))}
          </List>
        </Collapsible>
      )}

      {criando && (
        <Janela titulo="Nova matéria" aoFechar={() => setCriando(false)}>
          <FormularioNome rotulo="Nome da matéria ou curso" textoBotao="Adicionar" aoSalvar={criar} aoCancelar={() => setCriando(false)} />
          {paraDesarquivar && (
            <Button label={`Desarquivar ${paraDesarquivar.nome}`} onClick={() => desarquivar(paraDesarquivar)} />
          )}
        </Janela>
      )}
    </Pagina>
  )
}
