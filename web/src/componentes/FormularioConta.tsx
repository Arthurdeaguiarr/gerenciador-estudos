import { useState, type FormEvent, type ReactNode } from 'react'

type Props = {
  titulo: string
  textoBotao: string
  aoEnviar: (dados: FormData) => Promise<void>
  children: ReactNode // os campos
  rodape: ReactNode
}

// O que Login e Cadastro têm em comum: envio, carregamento e mensagem de erro.
export function FormularioConta({ titulo, textoBotao, aoEnviar, children, rodape }: Props) {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault() // sem isto, o navegador recarregaria a página
    setErro('')
    setEnviando(true)
    try {
      await aoEnviar(new FormData(evento.currentTarget))
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      setEnviando(false)
    }
  }

  return (
    <main className="conta">
      <h1>{titulo}</h1>
      <form onSubmit={enviar}>
        {children}
        {/* role="alert" faz o leitor de tela anunciar o erro */}
        <p role="alert" className="erro">
          {erro}
        </p>
        <button disabled={enviando}>{enviando ? 'Aguarde…' : textoBotao}</button>
      </form>
      <p>{rodape}</p>
    </main>
  )
}
