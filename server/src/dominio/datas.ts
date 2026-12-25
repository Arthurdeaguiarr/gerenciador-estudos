// Um dia do calendário é um texto "2026-12-23". Assim ele não muda conforme o fuso.
// O banco (colunas DATE) usa Date à meia-noite UTC; as duas funções abaixo convertem.

export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export function textoParaData(texto: string) {
  return new Date(`${texto}T00:00:00Z`)
}

export function dataParaTexto(data: Date) {
  return data.toISOString().slice(0, 10)
}

export function somarDias(texto: string, dias: number) {
  const data = textoParaData(texto)
  data.setUTCDate(data.getUTCDate() + dias)
  return dataParaTexto(data)
}

// 1 = domingo ... 7 = sábado
export function diaDaSemana(texto: string) {
  return textoParaData(texto).getUTCDay() + 1
}

// O dia e o minuto que o relógio marca em Brasília em um dado instante.
export function emBrasilia(instante: Date) {
  const texto = instante.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  // O formato sueco é "2026-12-23 14:05:00", fácil de separar.
  const [data = '', hora = ''] = texto.split(' ')
  const [horas = 0, minutos = 0] = hora.split(':').map(Number)
  return { data, minuto: horas * 60 + minutos }
}

export function inicioDaSemana(texto: string) {
  return somarDias(texto, 1 - diaDaSemana(texto))
}

// O instante (UTC) da meia-noite de um dia em Brasília. O -03:00 é fixo porque o
// Brasil não tem horário de verão desde 2019.
export function meiaNoiteEmBrasilia(texto: string) {
  return new Date(`${texto}T00:00:00-03:00`)
}

// "23/12 às 19:30", para as mensagens ao usuário.
export function descreverHorario({ data, minuto }: { data: string; minuto: number }) {
  const [, mes, dia] = data.split('-')
  const hora = String(Math.floor(minuto / 60)).padStart(2, '0')
  return `${dia}/${mes} às ${hora}:${String(minuto % 60).padStart(2, '0')}`
}
