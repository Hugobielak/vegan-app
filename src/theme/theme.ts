/** Design system « B+ » : doux, pastel, Nunito. Voir docs/dossier.md. */
export const colors = {
  bg: '#FBF7F2',
  surface: '#FFFFFF',
  ink: '#2A2633',
  muted: '#67626F',
  faint: '#8F8A97',
  line: '#EFEAE3',
  butter: '#FFEBC1',
  butterInk: '#8A6100',
  honey: '#F0A94B',
  matcha: '#DCEFD0',
  green: '#2F6B45',
  lav: '#ECE6FA',
  lavInk: '#5A46A0',
  rose: '#FCE3DE',
  roseInk: '#9A3B2E',
  // Écran caméra
  camera: '#16131C',
  scrim: 'rgba(22, 19, 28, 0.55)',
  shade: 'rgba(22, 19, 28, 0.32)',
  glass: 'rgba(255, 255, 255, 0.18)',
  laser: '#B7E07A',
  white: '#FFFFFF',
  // Voiles posés sur les pastels et sur les photos
  veil: 'rgba(255, 255, 255, 0.72)',
  veilSoft: 'rgba(255, 255, 255, 0.34)',
  bar: 'rgba(255, 255, 255, 0.97)',
  clear: 'transparent',
  // Dégradé posé en bas des grandes photos, pour lire le texte
  photoShade: '#17120F',
  hairline: 'rgba(42, 38, 51, 0.09)',
} as const;

export const fonts = {
  /** Gros titres seulement : une police de livre de cuisine, ronde et gourmande. */
  title: 'Caprasimo_400Regular',
  regular: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const radius = { sm: 14, md: 20, lg: 28, xl: 36, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

/** Ombre des objets « posés » : photos, tirages, grandes cartes. */
export const lift = {
  shadowColor: '#4A3522',
  shadowOpacity: 0.2,
  shadowRadius: 26,
  shadowOffset: { width: 0, height: 16 },
  elevation: 9,
} as const;

export const shadow = {
  shadowColor: '#2A2633',
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;

/** Ressorts communs : une seule « main » pour toute l'app. */
export const springs = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  soft: { damping: 17, stiffness: 190, mass: 0.8 },
  pop: { damping: 10, stiffness: 190, mass: 0.7 },
} as const;

export type Tone = 'butter' | 'matcha' | 'lav' | 'rose' | 'surface';
export const tones: Record<Tone, { bg: string; fg: string }> = {
  butter: { bg: colors.butter, fg: colors.butterInk },
  matcha: { bg: colors.matcha, fg: colors.green },
  lav: { bg: colors.lav, fg: colors.lavInk },
  rose: { bg: colors.rose, fg: colors.roseInk },
  surface: { bg: colors.surface, fg: colors.ink },
};
