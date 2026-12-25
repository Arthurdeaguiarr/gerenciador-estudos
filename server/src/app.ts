import path from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import { env } from './env.js'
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

// Atrás de um proxy, o IP de quem acessa vem em um cabeçalho. Sem isto, o limite de
// tentativas veria todo mundo com o mesmo IP: um errando a senha bloquearia os outros.
app.set('trust proxy', env.PROXIES)

// Cabeçalhos de segurança: só roda script do próprio site, não abre dentro de outro site,
// exige HTTPS e não anuncia que usa Express.
app.use(helmet())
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
  // O nome desses arquivos muda a cada versão, então o navegador pode guardá-los. Um que não
  // existe responde 404 (fallthrough: false), e não a página do React no lugar do script.
  app.use('/assets', express.static(path.join(pastaWeb, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
  app.use(express.static(pastaWeb))
  app.get('/{*caminho}', (_req, res) => {
    res.sendFile('index.html', { root: pastaWeb })
  })
}

app.use(tratarErros)
