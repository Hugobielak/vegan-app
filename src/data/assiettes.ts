import type { ImageSource } from 'expo-image';
import type { cloths } from '@/theme/theme';

/** Ingrédients posés sur la table (scripts/assiettes/table.py). */
export const PROPS = {
  ail: require('../../assets/images/table/ail.webp'),
  aubergine: require('../../assets/images/table/aubergine.webp'),
  champignon: require('../../assets/images/table/champignon.webp'),
  champignon2: require('../../assets/images/table/champignon2.webp'),
  citron: require('../../assets/images/table/citron.webp'),
  coriandre: require('../../assets/images/table/coriandre.webp'),
  epinard: require('../../assets/images/table/epinard.webp'),
  grappe: require('../../assets/images/table/grappe.webp'),
  persil: require('../../assets/images/table/persil.webp'),
  piment: require('../../assets/images/table/piment.webp'),
  pois: require('../../assets/images/table/pois.webp'),
  poivre: require('../../assets/images/table/poivre.webp'),
  tomate: require('../../assets/images/table/tomate.webp'),
} satisfies Record<string, ImageSource>;

export type Prop = keyof typeof PROPS;
/** `around` : en bas à gauche, en bas à droite, en haut à droite. */
export type Plate = { image: ImageSource; cloth: keyof typeof cloths; around: readonly [Prop, Prop, Prop]; /** Il fume. */ hot: boolean };

/** Un plat sans assiette détourée a quand même sa table. */
export const AROUND: Plate['around'] = ['epinard', 'poivre', 'ail'];

/** Assiettes détourées dans la photo de leur recette (scripts/assiettes/detourer.py), avec la nappe et les ingrédients qui les mettent en valeur. */
export const PLATES: Record<string, Plate> = {
  'aloo-gobi': { image: require('../../assets/images/assiettes/aloo-gobi.webp'), cloth: 'prune', around: ['coriandre', 'ail', 'poivre'], hot: true },
  'artichauts-rotis': { image: require('../../assets/images/assiettes/artichauts-rotis.webp'), cloth: 'brique', around: ['citron', 'persil', 'ail'], hot: true },
  'artichauts-vapeur': { image: require('../../assets/images/assiettes/artichauts-vapeur.webp'), cloth: 'nuit', around: ['citron', 'ail', 'persil'], hot: true },
  borsch: { image: require('../../assets/images/assiettes/borsch.webp'), cloth: 'foret', around: ['ail', 'persil', 'poivre'], hot: true },
  'bouillon-champignons': { image: require('../../assets/images/assiettes/bouillon-champignons.webp'), cloth: 'prune', around: ['champignon', 'piment', 'coriandre'], hot: true },
  'bowl-avocat-orange': { image: require('../../assets/images/assiettes/bowl-avocat-orange.webp'), cloth: 'petrole', around: ['pois', 'citron', 'epinard'], hot: false },
  'curry-pois-chiches': { image: require('../../assets/images/assiettes/curry-pois-chiches.webp'), cloth: 'foret', around: ['coriandre', 'piment', 'ail'], hot: true },
  'dal-courge': { image: require('../../assets/images/assiettes/dal-courge.webp'), cloth: 'petrole', around: ['ail', 'coriandre', 'piment'], hot: true },
  'haricots-blancs-tomate': { image: require('../../assets/images/assiettes/haricots-blancs-tomate.webp'), cloth: 'foret', around: ['grappe', 'ail', 'persil'], hot: true },
  houmous: { image: require('../../assets/images/assiettes/houmous.webp'), cloth: 'brique', around: ['citron', 'persil', 'poivre'], hot: false },
  'penne-courge': { image: require('../../assets/images/assiettes/penne-courge.webp'), cloth: 'petrole', around: ['epinard', 'ail', 'poivre'], hot: true },
  'penne-lentilles': { image: require('../../assets/images/assiettes/penne-lentilles.webp'), cloth: 'nuit', around: ['grappe', 'epinard', 'ail'], hot: true },
  'risotto-champignons': { image: require('../../assets/images/assiettes/risotto-champignons.webp'), cloth: 'brique', around: ['champignon', 'persil', 'champignon2'], hot: true },
  'riz-saute': { image: require('../../assets/images/assiettes/riz-saute.webp'), cloth: 'brique', around: ['pois', 'piment', 'coriandre'], hot: true },
  'tian-aubergine': { image: require('../../assets/images/assiettes/tian-aubergine.webp'), cloth: 'nuit', around: ['aubergine', 'tomate', 'persil'], hot: true },
  'veloute-brocoli': { image: require('../../assets/images/assiettes/veloute-brocoli.webp'), cloth: 'prune', around: ['persil', 'pois', 'ail'], hot: true },
  'veloute-carotte': { image: require('../../assets/images/assiettes/veloute-carotte.webp'), cloth: 'nuit', around: ['coriandre', 'poivre', 'ail'], hot: true },
  'veloute-champignons': { image: require('../../assets/images/assiettes/veloute-champignons.webp'), cloth: 'prune', around: ['champignon2', 'persil', 'champignon'], hot: true },
  'veloute-courge': { image: require('../../assets/images/assiettes/veloute-courge.webp'), cloth: 'foret', around: ['epinard', 'poivre', 'ail'], hot: true },
  'veloute-tomate': { image: require('../../assets/images/assiettes/veloute-tomate.webp'), cloth: 'petrole', around: ['tomate', 'persil', 'grappe'], hot: true },
};
