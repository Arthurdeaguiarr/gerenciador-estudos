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
