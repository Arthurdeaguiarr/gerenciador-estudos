import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

// O tema neutro do Astryx em azul e branco. O azul é pouco saturado e o fundo não é
// branco puro, para cansar menos os olhos. Cada par é [tema claro, tema escuro].
// Para mudar a cor do app inteiro, basta mudar aqui (e as do menu e dos gráficos, em estilos/).
export const temaEstudos = defineTheme({
  name: 'estudos',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#3A6EA5', '#9CC3EC'],
    '--color-on-accent': ['#FFFFFF', '#0E2236'],
    '--color-text-accent': ['#2F5F93', '#9CC3EC'],
    '--color-icon-accent': ['#2F5F93', '#9CC3EC'],
    '--color-accent-muted': ['#3A6EA51F', '#9CC3EC2E'],
    '--color-background-body': ['#F3F7FC', '#10171F'],
    '--color-background-surface': ['#FFFFFF', '#18212B'],
    '--color-background-card': ['#FFFFFF', '#18212B'],
    '--color-background-popover': ['#FFFFFF', '#1E2935'],
    '--color-background-muted': ['#E6EDF6', '#233040'],
    '--color-border-emphasized': ['#C6D2E0', '#46586B'], // bordas dos campos e fundo das barras

    // Títulos maiores e cantos mais redondos, para combinar com o menu.
    '--text-heading-1-size': '32px',
    '--text-heading-1-leading': '1.2',
    '--radius-container': '20px',
    '--radius-element': '12px',
  },
  components: {
    button: { base: { borderRadius: '999px' } },
  },
})
