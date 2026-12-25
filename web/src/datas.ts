// Um dia é um texto "2026-12-23", como no servidor. As contas usam UTC para o
// fuso do computador não mudar o dia.

export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export function hojeEmBrasilia() {
  // O formato sueco de data é justamente "2026-12-23".
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
}

export function somarDias(texto: string, dias: number) {
  const data = new Date(`${texto}T00:00:00Z`)
  data.setUTCDate(data.getUTCDate() + dias)
  return data.toISOString().slice(0, 10)
}

// O domingo da semana em que o dia cai.
export function inicioDaSemana(texto: string) {
  return somarDias(texto, -new Date(`${texto}T00:00:00Z`).getUTCDay())
}

export function diaEMes(texto: string) {
  const [, mes, dia] = texto.split('-')
  return `${dia}/${mes}`
}

export function nomeDoDia(texto: string) {
  return `${DIAS[new Date(`${texto}T00:00:00Z`).getUTCDay()]}, ${diaEMes(texto)}`
}

// "Sexta, 25 de dezembro"
export function dataPorExtenso(texto: string) {
  const data = new Date(`${texto}T00:00:00Z`)
  const mes = data.toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' })
  return `${DIAS[data.getUTCDay()]}, ${data.getUTCDate()} de ${mes}`
}

// O <input type="datetime-local"> usa "2026-12-23T19:30", sem fuso. Aqui ele é sempre
// o horário de Brasília (-03:00 fixo: não há horário de verão desde 2019).
export function paraInstante(local: string) {
  return new Date(`${local}:00-03:00`).toISOString()
}

export function paraLocal(instante: string | Date) {
  return new Date(instante)
    .toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' })
    .slice(0, 16)
    .replace(' ', 'T')
}
