import { z } from 'zod'

// O :id da URL chega como texto. O máximo é o maior valor de uma coluna INT.
const esquemaId = z.coerce.number('Identificador inválido.').int().positive().max(2147483647)

export function lerId(valor: unknown) {
  return esquemaId.parse(valor)
}

export const ERRO_FIM = 'O fim precisa ser depois do início.'

export function terminaDepois(horario: { inicioMinuto: number; fimMinuto: number }) {
  return horario.fimMinuto > horario.inicioMinuto
}
