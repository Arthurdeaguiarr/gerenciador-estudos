import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'

// Erro previsto: os serviços lançam, e o tratador abaixo transforma em resposta.
export class ErroApp extends Error {
  constructor(
    public status: number,
    public codigo: string,
    mensagem: string,
  ) {
    super(mensagem)
  }
}

export function rotaNaoEncontrada() {
  throw new ErroApp(404, 'NAO_ENCONTRADO', 'Recurso não encontrado.')
}

// O Express reconhece um tratador de erros pelos quatro parâmetros, por isso o
// último existe mesmo sem ser usado.
export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (erro instanceof ErroApp) {
    res.status(erro.status).json({ erro: { codigo: erro.codigo, mensagem: erro.message } })
    return
  }

  // As rotas validam com esquema.parse(), que lança ZodError. Basta o primeiro problema.
  if (erro instanceof z.ZodError) {
    const mensagem = erro.issues[0]?.message ?? 'Dados inválidos.'
    res.status(400).json({ erro: { codigo: 'DADOS_INVALIDOS', mensagem } })
    return
  }

  // O próprio Express recusa JSON malformado, corpo grande demais e endereço inválido.
  // Esses erros já trazem o status certo, de 400 a 499.
  if (erro instanceof Error && 'status' in erro) {
    const status = Number(erro.status)
    if (status >= 400 && status < 500) {
      res.status(status).json({ erro: { codigo: 'DADOS_INVALIDOS', mensagem: 'Pedido inválido.' } })
      return
    }
  }

  // Erro inesperado: o detalhe fica no servidor e não vai para o navegador.
  console.error(erro)
  res.status(500).json({ erro: { codigo: 'ERRO_INTERNO', mensagem: 'Algo deu errado.' } })
}
