import type { ImageSource } from 'expo-image';

/** Couches calculées par scripts/3d (bol.py puis post_bol.py, cuillere.py, de.py). */
export const DECOR: ImageSource = require('../../../assets/images/melange/decor.webp');
export const RIM: ImageSource = require('../../../assets/images/melange/bord.webp');
export const ARM: ImageSource = require('../../../assets/images/melange/bras.webp');
/** La cuillère entière, de face, et sa hauteur pour une largeur de 1. */
export const SPOON: ImageSource = require('../../../assets/images/melange/cuillere.webp');
export const SPOON_RATIO = 1339 / 234;
/** Formes blanches à teinter, et leur relief à poser par-dessus. */
export const CUBE: ImageSource = require('../../../assets/images/melange/de.webp');
export const CUBE_LIGHT: ImageSource = require('../../../assets/images/melange/de-relief.webp');
export const DROP: ImageSource = require('../../../assets/images/melange/goutte.webp');
export const DROP_LIGHT: ImageSource = require('../../../assets/images/melange/goutte-relief.webp');
