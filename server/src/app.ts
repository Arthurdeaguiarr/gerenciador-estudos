import path from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import { z } from 'zod'
import { autenticar } from './middlewares/autenticacao.js'
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js'
import { rotasDisponibilidade, rotasIndisponibilidades } from './modulos/agenda/agenda.rotas.js'
import { rotasAgente, rotasPropostas } from './modulos/agente/agente.rotas.js'
import { rotasAuth, rotasUsuario } from './modulos/auth/auth.rotas.js'
import { rotasMetas } from './modulos/metas/metas.rotas.js'
import { rotasDashboard, rotasSemanas } from './modulos/metas/semanas.rotas.js'
import { rotasAtividades, rotasMaterias } from './modulos/materias/materias.rotas.js'
import { rotasConfiguracao, rotasPerfil } from './modulos/perfil/perfil.rotas.js'
import { rotasSessoes } from './modulos/sessoes/sessoes.rotas.js'

// Mensagens de validação do Zod em português.
z.config(z.locales.pt())

// Monta o Express sem abrir porta, para os testes poderem usar o app direto.
export const app = express()

app.disable('x-powered-by')
app.use(express.json())
app.use(cookieParser())

app.use('/api/auth', rotasAuth)

// Daqui para baixo, tudo em /api exige login. Uma rota nova já nasce protegida.
app.use('/api', autenticar)
app.use('/api/usuario', rotasUsuario)
app.use('/api/materias', rotasMaterias)
app.use('/api/atividades', rotasAtividades)
app.use('/api/disponibilidade', rotasDisponibilidade)
app.use('/api/perfil', rotasPerfil)
app.use('/api/configuracao', rotasConfiguracao)
app.use('/api/metas', rotasMetas)
app.use('/api/semanas', rotasSemanas)
app.use('/api/dashboard', rotasDashboard)
app.use('/api/indisponibilidades', rotasIndisponibilidades)
app.use('/api/sessoes', rotasSessoes)
app.use('/api/agente', rotasAgente)
app.use('/api/propostas', rotasPropostas)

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
