import type { ImageSource } from 'expo-image';

/** Couches calculées par scripts/3d/bol.py puis post_bol.py. */
export const DECOR: ImageSource = require('../../../assets/images/melange/decor.webp');
export const RIM: ImageSource = require('../../../assets/images/melange/bord.webp');
export const SPOON: ImageSource = require('../../../assets/images/melange/cuillere.webp');
export const ARM: ImageSource = require('../../../assets/images/melange/bras.webp');
/** Relief du liquide : seulement ses ombres et ses reflets. La couleur vient des aliments. Un tiers de tour, en boucle. */
export const CALM: ImageSource[] = [
  require('../../../assets/images/melange/calme-00.webp'),
  require('../../../assets/images/melange/calme-01.webp'),
  require('../../../assets/images/melange/calme-02.webp'),
  require('../../../assets/images/melange/calme-03.webp'),
  require('../../../assets/images/melange/calme-04.webp'),
  require('../../../assets/images/melange/calme-05.webp'),
  require('../../../assets/images/melange/calme-06.webp'),
  require('../../../assets/images/melange/calme-07.webp'),
  require('../../../assets/images/melange/calme-08.webp'),
  require('../../../assets/images/melange/calme-09.webp'),
  require('../../../assets/images/melange/calme-10.webp'),
  require('../../../assets/images/melange/calme-11.webp'),
];
export const WHIRL: ImageSource[] = [
  require('../../../assets/images/melange/tourbillon-00.webp'),
  require('../../../assets/images/melange/tourbillon-01.webp'),
  require('../../../assets/images/melange/tourbillon-02.webp'),
  require('../../../assets/images/melange/tourbillon-03.webp'),
  require('../../../assets/images/melange/tourbillon-04.webp'),
  require('../../../assets/images/melange/tourbillon-05.webp'),
  require('../../../assets/images/melange/tourbillon-06.webp'),
  require('../../../assets/images/melange/tourbillon-07.webp'),
  require('../../../assets/images/melange/tourbillon-08.webp'),
  require('../../../assets/images/melange/tourbillon-09.webp'),
  require('../../../assets/images/melange/tourbillon-10.webp'),
  require('../../../assets/images/melange/tourbillon-11.webp'),
  require('../../../assets/images/melange/tourbillon-12.webp'),
  require('../../../assets/images/melange/tourbillon-13.webp'),
  require('../../../assets/images/melange/tourbillon-14.webp'),
  require('../../../assets/images/melange/tourbillon-15.webp'),
  require('../../../assets/images/melange/tourbillon-16.webp'),
  require('../../../assets/images/melange/tourbillon-17.webp'),
  require('../../../assets/images/melange/tourbillon-18.webp'),
  require('../../../assets/images/melange/tourbillon-19.webp'),
];
/** Un dé : sa forme, teintée dans l'app, et ses ombres et reflets. */
export const CUBE: ImageSource = require('../../../assets/images/melange/de.webp');
export const CUBE_LIGHT: ImageSource = require('../../../assets/images/melange/de-relief.webp');
