import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // O navegador vê uma origem só; o Vite repassa /api para o Express.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
