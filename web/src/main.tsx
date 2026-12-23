import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// O "!" diz ao TypeScript que o elemento existe: ele está no index.html.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
