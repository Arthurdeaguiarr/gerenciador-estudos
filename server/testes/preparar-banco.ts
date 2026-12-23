import { execSync } from 'node:child_process'

// Cria o banco de teste, se preciso, e aplica as migrações antes dos testes.
export default function prepararBanco() {
  if (!process.env.DATABASE_URL?.endsWith('_teste')) {
    throw new Error('Os testes só podem rodar em um banco com o sufixo _teste.')
  }
  execSync('npx prisma migrate deploy', { stdio: 'pipe' })
}
