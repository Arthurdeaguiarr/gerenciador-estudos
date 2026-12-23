// O <input type="time"> usa texto ("19:30"); o servidor usa minutos (1170).

export function paraTexto(minutos: number) {
  const hora = Math.floor(minutos / 60) % 24 // 1440 (fim do dia) aparece como 00:00
  return `${String(hora).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}

export function paraMinutos(texto: string) {
  const [hora = 0, minuto = 0] = texto.split(':').map(Number)
  return hora * 60 + minuto
}

// Terminar às 00:00 é o fim do dia (1440), não o começo.
export function fimParaMinutos(texto: string) {
  return paraMinutos(texto) || 1440
}

// 90 vira "1h30"; 120 vira "2h"; 45 vira "45min".
export function duracao(minutos: number) {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto}min`
  return resto === 0 ? `${horas}h` : `${horas}h${String(resto).padStart(2, '0')}`
}
