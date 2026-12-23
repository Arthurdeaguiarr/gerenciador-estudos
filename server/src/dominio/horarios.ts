// Horários em minutos desde a meia-noite: 19h30 = 1170.
export type Intervalo = { inicioMinuto: number; fimMinuto: number }

// Em ordem de início, basta comparar cada intervalo com o anterior.
// Encostar pode: 8h às 9h e 9h às 10h não se sobrepõem.
export function temSobreposicao(intervalos: Intervalo[]) {
  const ordenados = [...intervalos].sort((a, b) => a.inicioMinuto - b.inicioMinuto)

  return ordenados.some((atual, i) => {
    const anterior = ordenados[i - 1]
    return anterior !== undefined && atual.inicioMinuto < anterior.fimMinuto
  })
}

// Tira os intervalos ocupados dos disponíveis e devolve o que sobra.
export function horariosLivres(disponiveis: Intervalo[], ocupados: Intervalo[]) {
  let livres = juntarEncostados(disponiveis)

  for (const ocupado of ocupados) {
    livres = livres.flatMap((livre) =>
      // O que sobra antes e depois do ocupado; pedaços vazios são descartados.
      [
        { inicioMinuto: livre.inicioMinuto, fimMinuto: Math.min(livre.fimMinuto, ocupado.inicioMinuto) },
        { inicioMinuto: Math.max(livre.inicioMinuto, ocupado.fimMinuto), fimMinuto: livre.fimMinuto },
      ].filter((pedaco) => pedaco.fimMinuto > pedaco.inicioMinuto),
    )
  }
  return livres
}

export function cabeEm(intervalo: Intervalo, livres: Intervalo[]) {
  return livres.some(
    (livre) =>
      intervalo.inicioMinuto >= livre.inicioMinuto && intervalo.fimMinuto <= livre.fimMinuto,
  )
}

// 8h às 9h e 9h às 10h viram 8h às 10h, para um bloco poder ocupar os dois.
function juntarEncostados(intervalos: Intervalo[]) {
  const juntos: Intervalo[] = []
  for (const atual of [...intervalos].sort((a, b) => a.inicioMinuto - b.inicioMinuto)) {
    const ultimo = juntos.at(-1)
    if (ultimo && atual.inicioMinuto <= ultimo.fimMinuto) {
      ultimo.fimMinuto = Math.max(ultimo.fimMinuto, atual.fimMinuto)
    } else {
      juntos.push({ inicioMinuto: atual.inicioMinuto, fimMinuto: atual.fimMinuto })
    }
  }
  return juntos
}
