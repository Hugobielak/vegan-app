import type { ImageSource } from 'expo-image';
import type { cloths } from '@/theme/theme';

/** Ingrédients posés sur la table (scripts/assiettes/table.py). */
export const PROPS = {
  champignon: require('../../assets/images/table/champignon.webp'),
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
export const AROUND: Plate['around'] = ['epinard', 'poivre', 'coriandre'];

/** Les seuls plats montrés sur la table de l'accueil : une assiette ou un bol rond, vu du dessus, entier et net. Détourées dans la photo de leur recette (scripts/assiettes/detourer.py), avec la nappe et les ingrédients qui les mettent en valeur. */
export const PLATES: Record<string, Plate> = {
  'aloo-gobi': { image: require('../../assets/images/assiettes/aloo-gobi.webp'), cloth: 'prune', around: ['coriandre', 'piment', 'poivre'], hot: true },
  'bouillon-champignons': { image: require('../../assets/images/assiettes/bouillon-champignons.webp'), cloth: 'prune', around: ['champignon', 'piment', 'coriandre'], hot: true },
  'bowl-avocat-orange': { image: require('../../assets/images/assiettes/bowl-avocat-orange.webp'), cloth: 'petrole', around: ['pois', 'citron', 'epinard'], hot: false },
  'bowl-proteine': { image: require('../../assets/images/assiettes/bowl-proteine.webp'), cloth: 'nuit', around: ['grappe', 'citron', 'epinard'], hot: false },
  'bowl-quinoa-avocat': { image: require('../../assets/images/assiettes/bowl-quinoa-avocat.webp'), cloth: 'brique', around: ['epinard', 'citron', 'tomate'], hot: false },
  'curry-pois-chiches': { image: require('../../assets/images/assiettes/curry-pois-chiches.webp'), cloth: 'foret', around: ['coriandre', 'epinard', 'piment'], hot: true },
  'dal-courge': { image: require('../../assets/images/assiettes/dal-courge.webp'), cloth: 'petrole', around: ['piment', 'coriandre', 'poivre'], hot: true },
  'falafels': { image: require('../../assets/images/assiettes/falafels.webp'), cloth: 'nuit', around: ['citron', 'persil', 'tomate'], hot: true },
  houmous: { image: require('../../assets/images/assiettes/houmous.webp'), cloth: 'brique', around: ['citron', 'persil', 'poivre'], hot: false },
  'nouilles-tofu': { image: require('../../assets/images/assiettes/nouilles-tofu.webp'), cloth: 'petrole', around: ['piment', 'coriandre', 'poivre'], hot: true },
  'penne-courge': { image: require('../../assets/images/assiettes/penne-courge.webp'), cloth: 'prune', around: ['epinard', 'poivre', 'tomate'], hot: true },
  'penne-lentilles': { image: require('../../assets/images/assiettes/penne-lentilles.webp'), cloth: 'nuit', around: ['grappe', 'epinard', 'poivre'], hot: true },
  'risotto-champignons': { image: require('../../assets/images/assiettes/risotto-champignons.webp'), cloth: 'brique', around: ['champignon', 'persil', 'poivre'], hot: true },
  'riz-saute': { image: require('../../assets/images/assiettes/riz-saute.webp'), cloth: 'brique', around: ['pois', 'piment', 'coriandre'], hot: true },
  'veloute-brocoli': { image: require('../../assets/images/assiettes/veloute-brocoli.webp'), cloth: 'prune', around: ['persil', 'pois', 'poivre'], hot: true },
  'veloute-carotte': { image: require('../../assets/images/assiettes/veloute-carotte.webp'), cloth: 'nuit', around: ['coriandre', 'poivre', 'piment'], hot: true },
  'veloute-courge': { image: require('../../assets/images/assiettes/veloute-courge.webp'), cloth: 'foret', around: ['epinard', 'poivre', 'persil'], hot: true },
  'veloute-fenouil': { image: require('../../assets/images/assiettes/veloute-fenouil.webp'), cloth: 'brique', around: ['citron', 'persil', 'poivre'], hot: true },
  'veloute-poivron': { image: require('../../assets/images/assiettes/veloute-poivron.webp'), cloth: 'foret', around: ['tomate', 'coriandre', 'piment'], hot: true },
  'veloute-tomate': { image: require('../../assets/images/assiettes/veloute-tomate.webp'), cloth: 'petrole', around: ['tomate', 'persil', 'epinard'], hot: true },
};
