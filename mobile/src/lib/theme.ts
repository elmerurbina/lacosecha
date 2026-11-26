/** Colores y tipografía (los mismos tokens que src/styles/global.css del sitio). */
export const colors = {
  black: '#0a0a0a',
  surface: '#131211',
  surface2: '#1b1a18',
  surface3: '#252320',
  line: 'rgba(255,255,255,0.09)',
  lineGold: 'rgba(227,169,43,0.35)',
  white: '#faf8f3',
  text: '#ece8df',
  muted: '#b3ad9f',
  gold: '#e3a92b',
  goldLight: '#f4c95d',
  goldDark: '#b8811a',
  goldSoft: 'rgba(227,169,43,0.12)',
  onGold: '#120d02',
  danger: '#ff8a80',
  success: '#8fd19e',
} as const;

export const fonts = {
  display: 'PlayfairDisplay_600SemiBold',
  displayItalic: 'PlayfairDisplay_400Regular_Italic',
  body: 'Manrope_400Regular',
  medium: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
} as const;

export const radius = { sm: 10, md: 14, lg: 22, pill: 999 } as const;
export const space = (n: number) => n * 4;

/** Tamaño mínimo de área táctil recomendado por Android (48 dp). */
export const HIT = 48;
