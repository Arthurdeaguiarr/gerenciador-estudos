import { StrictMode, type ComponentProps } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link } from 'react-router'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { LinkProvider } from '@astryxdesign/core/Link'
import { Theme } from '@astryxdesign/core/theme'
import ptBR from '@astryxdesign/core/locales/pt-BR.generated.js'
// A ordem importa: fontes, ajustes do navegador e estilos dos componentes.
import '@astryxdesign/theme-neutral/fonts.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import { App } from './App'
import { LimiteDeErro } from './componentes/LimiteDeErro'
import { temaEstudos } from './tema'

// O Astryx usa "href" nos links; o React Router usa "to". Este componente traduz,
// para trocar de página sem recarregar o app.
function LinkDoRoteador({ href, ...resto }: ComponentProps<'a'>) {
  return <Link to={href ?? '/'} {...resto} />
}

// O "!" diz ao TypeScript que o elemento existe: ele está no index.html.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InternationalizationProvider locale="pt-BR" messages={{ 'pt-BR': ptBR }}>
      <Theme theme={temaEstudos}>
        <LinkProvider component={LinkDoRoteador}>
          <BrowserRouter>
            <LimiteDeErro><App /></LimiteDeErro>
          </BrowserRouter>
        </LinkProvider>
      </Theme>
    </InternationalizationProvider>
  </StrictMode>,
)
