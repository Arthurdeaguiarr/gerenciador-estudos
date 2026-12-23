import { app } from './app.js'
import { env } from './env.js'

app.listen(env.PORT, (erro) => {
  if (erro) throw erro
  console.log(`Servidor em http://localhost:${env.PORT}`)
})
