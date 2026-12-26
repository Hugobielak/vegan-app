import type { ImageSource } from 'expo-image';
import type { cloths } from '@/theme/theme';

export type Plate = { image: ImageSource; cloth: keyof typeof cloths };

/** Assiettes détourées dans la photo de leur recette (scripts/assiettes/detourer.py), avec la nappe qui les met en valeur. */
export const PLATES: Record<string, Plate> = {
  'aloo-gobi': { image: require('../../assets/images/assiettes/aloo-gobi.webp'), cloth: 'prune' },
  'artichauts-rotis': { image: require('../../assets/images/assiettes/artichauts-rotis.webp'), cloth: 'brique' },
  'artichauts-vapeur': { image: require('../../assets/images/assiettes/artichauts-vapeur.webp'), cloth: 'ocre' },
  borsch: { image: require('../../assets/images/assiettes/borsch.webp'), cloth: 'foret' },
  'bouillon-champignons': { image: require('../../assets/images/assiettes/bouillon-champignons.webp'), cloth: 'prune' },
  'bowl-avocat-orange': { image: require('../../assets/images/assiettes/bowl-avocat-orange.webp'), cloth: 'petrole' },
  'couscous-legumes': { image: require('../../assets/images/assiettes/couscous-legumes.webp'), cloth: 'brique' },
  'curry-pois-chiches': { image: require('../../assets/images/assiettes/curry-pois-chiches.webp'), cloth: 'foret' },
  'dal-courge': { image: require('../../assets/images/assiettes/dal-courge.webp'), cloth: 'petrole' },
  'haricots-blancs-tomate': { image: require('../../assets/images/assiettes/haricots-blancs-tomate.webp'), cloth: 'olive' },
  houmous: { image: require('../../assets/images/assiettes/houmous.webp'), cloth: 'brique' },
  'penne-courge': { image: require('../../assets/images/assiettes/penne-courge.webp'), cloth: 'petrole' },
  'penne-lentilles': { image: require('../../assets/images/assiettes/penne-lentilles.webp'), cloth: 'olive' },
  'risotto-champignons': { image: require('../../assets/images/assiettes/risotto-champignons.webp'), cloth: 'ocre' },
  'riz-saute': { image: require('../../assets/images/assiettes/riz-saute.webp'), cloth: 'brique' },
  'tian-aubergine': { image: require('../../assets/images/assiettes/tian-aubergine.webp'), cloth: 'ocre' },
  'veloute-blanc': { image: require('../../assets/images/assiettes/veloute-blanc.webp'), cloth: 'olive' },
  'veloute-brocoli': { image: require('../../assets/images/assiettes/veloute-brocoli.webp'), cloth: 'prune' },
  'veloute-carotte': { image: require('../../assets/images/assiettes/veloute-carotte.webp'), cloth: 'petrole' },
  'veloute-champignons': { image: require('../../assets/images/assiettes/veloute-champignons.webp'), cloth: 'prune' },
  'veloute-courge': { image: require('../../assets/images/assiettes/veloute-courge.webp'), cloth: 'foret' },
  'veloute-tomate': { image: require('../../assets/images/assiettes/veloute-tomate.webp'), cloth: 'petrole' },
};
