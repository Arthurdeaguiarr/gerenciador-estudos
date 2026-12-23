import { chamarApi } from './cliente'

export type ResumoSemana = {
  inicio: string
  minutosTeoria: number
  minutosPratica: number
  minutosPlanejados: number
  diasEstudados: number
  metas: number
  alcancadas: number
}
export type ResumoMateria = {
  materiaId: number
  materia: string
  minutosTeoria: number
  minutosPratica: number
  metas: number
  alcancadas: number
}
export type Dashboard = {
  inicio: string
  semanasSeguidas: number
  semanas: ResumoSemana[] // da mais antiga para a atual
  materias: ResumoMateria[] // da mais estudada para a menos
}

export function buscarDashboard(semanas: number) {
  return chamarApi<Dashboard>('GET', `/dashboard?semanas=${semanas}`)
}
