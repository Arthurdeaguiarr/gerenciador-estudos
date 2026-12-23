import { emBrasilia, meiaNoiteEmBrasilia, somarDias } from '../../dominio/datas.js'
import { duracaoEmMinutos } from '../../dominio/progresso.js'
import { ErroApp } from '../../middlewares/erros.js'
import * as repositorio from './sessoes.repositorio.js'

type SessaoDoBanco = NonNullable<Awaited<ReturnType<typeof repositorio.buscar>>>

export async function listarDaSemana(usuarioId: number, semana: string) {
  const [sessoes, emAndamento] = await Promise.all([
    repositorio.listar(
      usuarioId,
      meiaNoiteEmBrasilia(semana),
      meiaNoiteEmBrasilia(somarDias(semana, 7)),
    ),
    repositorio.buscarEmAndamento(usuarioId),
  ])
  return {
    sessoes: sessoes.filter((sessao) => sessao.fim).map(paraResposta),
    emAndamento: emAndamento && paraResposta(emAndamento), // seja de que semana for
  }
}

// As sessões encerradas entre dois dias, no formato que os cálculos usam.
export async function listarFeitas(usuarioId: number, desde: string, antesDe: string) {
  const sessoes = await repositorio.listar(
    usuarioId,
    meiaNoiteEmBrasilia(desde),
    meiaNoiteEmBrasilia(antesDe),
  )
  return sessoes.flatMap(({ inicio, fim, atividade }) =>
    fim
      ? [{ inicio, fim, tipo: atividade.tipo, materiaId: atividade.materia.id, materia: atividade.materia.nome }]
      : [],
  )
}

export async function registrar(
  usuarioId: number,
  dados: { atividadeId: number; inicio: Date; fim: Date },
) {
  await conferirAtividade(usuarioId, dados.atividadeId)
  return salvar(usuarioId, dados)
}

export async function iniciarCronometro(usuarioId: number, atividadeId: number) {
  await conferirAtividade(usuarioId, atividadeId)
  return salvar(usuarioId, { atividadeId, inicio: new Date(), fim: null })
}

export async function encerrar(usuarioId: number, id: number) {
  const sessao = await buscar(usuarioId, id)
  if (sessao.fim || !(await repositorio.encerrar(usuarioId, id, new Date()))) {
    throw new ErroApp(409, 'SESSAO_ENCERRADA', 'Esta sessão já foi encerrada.')
  }
  return paraResposta(await buscar(usuarioId, id))
}

export async function atualizar(
  usuarioId: number,
  id: number,
  dados: { atividadeId?: number; inicio?: Date; fim?: Date },
) {
  const atual = await buscar(usuarioId, id)
  if (dados.atividadeId && dados.atividadeId !== atual.atividade.id) {
    await conferirAtividade(usuarioId, dados.atividadeId)
  }
  return salvar(
    usuarioId,
    {
      atividadeId: dados.atividadeId ?? atual.atividade.id,
      inicio: dados.inicio ?? atual.inicio,
      fim: dados.fim ?? atual.fim,
    },
    id,
  )
}

export async function excluir(usuarioId: number, id: number) {
  if (!(await repositorio.excluir(usuarioId, id))) throw naoEncontrada()
}

async function salvar(
  usuarioId: number,
  dados: { atividadeId: number; inicio: Date; fim: Date | null },
  id?: number,
) {
  if (dados.fim && dados.fim <= dados.inicio) {
    throw new ErroApp(400, 'DADOS_INVALIDOS', 'A sessão precisa terminar depois de começar.')
  }
  if ((dados.fim ?? dados.inicio) > new Date()) {
    throw new ErroApp(400, 'DADOS_INVALIDOS', 'Só dá para registrar o que já foi estudado.')
  }

  const { sessao, sobreposta } = await repositorio.salvar(usuarioId, dados, id)
  if (sobreposta) {
    const mensagem = sobreposta.fim
      ? `Já existe uma sessão de ${sobreposta.atividade.nome} nesse horário (${descrever(sobreposta.inicio)}).`
      : 'O cronômetro está rodando nesse horário. Encerre-o primeiro.'
    throw new ErroApp(409, 'SESSAO_SOBREPOSTA', mensagem)
  }
  return paraResposta(sessao)
}

async function conferirAtividade(usuarioId: number, atividadeId: number) {
  const atividade = await repositorio.buscarAtividade(usuarioId, atividadeId)
  if (!atividade) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Atividade não encontrada.')
  if (atividade.materia.arquivadaEm) {
    throw new ErroApp(409, 'MATERIA_ARQUIVADA', 'Desarquive a matéria antes de registrar estudo.')
  }
}

async function buscar(usuarioId: number, id: number) {
  const sessao = await repositorio.buscar(usuarioId, id)
  if (!sessao) throw naoEncontrada()
  return sessao
}

function naoEncontrada() {
  return new ErroApp(404, 'NAO_ENCONTRADO', 'Sessão não encontrada.')
}

function descrever(instante: Date) {
  const { data, minuto } = emBrasilia(instante)
  const [, mes, dia] = data.split('-')
  const hora = String(Math.floor(minuto / 60)).padStart(2, '0')
  return `${dia}/${mes} às ${hora}:${String(minuto % 60).padStart(2, '0')}`
}

function paraResposta(sessao: SessaoDoBanco) {
  const { id, inicio, fim, atividade } = sessao
  return {
    id,
    inicio,
    fim,
    minutos: fim ? duracaoEmMinutos({ inicio, fim }) : null,
    atividadeId: atividade.id,
    atividade: atividade.nome,
    tipo: atividade.tipo,
    materia: atividade.materia.nome,
  }
}
