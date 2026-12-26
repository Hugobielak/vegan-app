/** « Potager de nuit » : vert forêt, crème et citron vert, Nunito. Jamais de blanc pur. Voir docs/design.md. */
export const colors = {
  bg: '#0C1712',
  surface: '#17271F',
  /** Contour d'un bouton rond posé sur la nappe. */
  outline: 'rgba(243, 238, 220, 0.5)',
  outlineSoft: 'rgba(243, 238, 220, 0.14)',
  // Le texte
  ink: '#F3EEDC',
  muted: '#A3B5A6',
  faint: '#7C9082',
  line: '#20342A',
  hairline: 'rgba(214, 240, 214, 0.10)',
  // L'action principale : fond citron vert, texte vert très sombre (aussi pour tout texte posé sur un fond clair)
  strong: '#BDEB72',
  onStrong: '#10210F',
  // Paires de couleurs : fond sombre, puis la même en clair pour le texte
  butter: '#3A2F14',
  butterInk: '#F2C265',
  matcha: '#24482F',
  green: '#A9E26B',
  lav: '#26324A',
  lavInk: '#B9CDFF',
  rose: '#43241F',
  roseInk: '#FF9C86',
  honey: '#F2B457',
  // Aplats francs, sous un texte crème
  greenBg: '#2E7347',
  lavBg: '#4C4391',
  roseBg: '#8E372B',
  // Écran caméra
  camera: '#0B110E',
  scrim: 'rgba(3, 8, 5, 0.7)',
  shade: 'rgba(3, 8, 5, 0.32)',
  glass: 'rgba(255, 244, 226, 0.16)',
  laser: '#C4EE7C',
  /** Le clair le plus clair de l'app : textes sur photo, bords des tirages. */
  white: '#FFF4E2',
  /** Le bouillon avant d'y mettre des aliments. */
  broth: '#FFEBC1',
  // Voile posé sur les photos
  bar: 'rgba(12, 23, 18, 0.86)',
  clear: 'transparent',
  // Dégradé posé en bas des grandes photos, pour lire le texte
  photoShade: '#0B0F0A',
} as const;

/** Fonds de l'accueil : la nappe change avec l'assiette. Tous assez sombres pour un texte crème. */
export const cloths = {
  foret: '#14392A',
  brique: '#74301A',
  petrole: '#113A42',
  ocre: '#62440D',
  prune: '#43233B',
  olive: '#3A4116',
} as const;

export const fonts = {
  regular: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const radius = { sm: 14, md: 20, lg: 28, xl: 36, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

/** Ombre des objets « posés » : photos, tirages, grandes cartes. */
export const lift = {
  shadowColor: '#000000',
  shadowOpacity: 0.36,
  shadowRadius: 26,
  shadowOffset: { width: 0, height: 16 },
  elevation: 9,
} as const;

/** Ombre des assiettes de l'accueil, posées bien au-dessus de la nappe. */
export const plateShadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.42,
  shadowRadius: 30,
  shadowOffset: { width: 0, height: 26 },
  elevation: 14,
} as const;

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.18,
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
