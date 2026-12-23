import path from 'node:path'
import express from 'express'
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js'

// Monta o Express sem abrir porta, para os testes poderem usar o app direto.
export const app = express()

app.disable('x-powered-by')
app.use(express.json())

// As rotas dos módulos entram aqui, a partir do passo 2.

// Um endereço desconhecido em /api responde JSON, e não a página do React.
app.use('/api', rotaNaoEncontrada)

// Em produção, o Express entrega o site pronto e deixa o React cuidar das páginas.
if (process.env.NODE_ENV === 'production') {
  const pastaWeb = path.resolve(import.meta.dirname, '../../web/dist')
  app.use(express.static(pastaWeb))
  app.get('/{*caminho}', (_req, res) => {
    res.sendFile('index.html', { root: pastaWeb })
  })
}

app.use(tratarErros)
