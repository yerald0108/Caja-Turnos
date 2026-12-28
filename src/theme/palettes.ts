/** Todos los colores que usa la app. Hay una paleta clara y otra oscura con las mismas claves. */
export type Palette = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;

  primary: string;
  primaryPressed: string;
  onPrimary: string;

  accent: string;
  accentSoft: string;

  text: string;
  textSecondary: string;
  textMuted: string;

  success: string;
  successSoft: string;
  danger: string;
  dangerPressed: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;

  overlay: string;
  /** Círculo de los interruptores. */
  thumb: string;
  /** Colores de los segmentos en los gráficos de pastel. */
  chartPalette: readonly string[];
};

const light: Palette = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF0F4',
  border: '#E1E5EB',

  primary: '#1F2D4D',
  primaryPressed: '#141E36',
  onPrimary: '#FFFFFF',

  accent: '#3E7CB1',
  accentSoft: '#D3E3F3',

  text: '#151A23',
  textSecondary: '#5A6472',
  textMuted: '#778091',

  success: '#1F7345',
  successSoft: '#E1F3E8',
  danger: '#B8352F',
  dangerPressed: '#9C2A25',
  dangerSoft: '#FBE6E4',
  warning: '#8F5C0F',
  warningSoft: '#FBF0D9',

  overlay: 'rgba(15, 20, 30, 0.45)',
  thumb: '#FFFFFF',
  chartPalette: ['#1F2D4D', '#4F8FCB', '#5FB49C', '#E0A458', '#C96F6F', '#8E7CC3'],
};

const dark: Palette = {
  background: '#0F1218',
  surface: '#171B23',
  surfaceMuted: '#212733',
  border: '#2B3240',

  primary: '#8DB1F2',
  primaryPressed: '#6F97DE',
  onPrimary: '#0B1020',

  accent: '#6EA6E0',
  accentSoft: '#34507A',

  text: '#EAEEF4',
  textSecondary: '#A3ACBA',
  textMuted: '#7A8496',

  success: '#5CC48A',
  successSoft: '#17332A',
  danger: '#F0807A',
  dangerPressed: '#DD6A64',
  dangerSoft: '#3B2123',
  warning: '#E2B25F',
  warningSoft: '#382E18',

  overlay: 'rgba(0, 0, 0, 0.62)',
  thumb: '#E6EAF1',
  chartPalette: ['#8DB1F2', '#5FB49C', '#E0A458', '#E27D7D', '#A99BE0', '#6EA6E0'],
};

export const palettes = { light, dark } as const;

/** Nombre de cualquier color de la paleta (sin la lista de colores de los gráficos). */
export type ColorKey = Exclude<keyof Palette, 'chartPalette'>;