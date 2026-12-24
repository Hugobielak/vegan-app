import type { SharedValue } from 'react-native-reanimated';

/** Déroulé du mélange, en secondes. Tout se cale dessus : images, vibrations et arrivée des recettes. */
export const MIX = { swirl: 0.85, dive: 0.5, spread: 0.75, lid: 2.05, clang: 2.3, pop: 3.25 } as const;
export const MAX_FOODS = 8;
/** Pendant le mélange, la caméra s'approche de la marmite. */
export const ZOOM = 1.34;
export const FLYER = 66;

/** Moment où le n-ième aliment plonge. */
export const diveAt = (i: number, n: number) => {
  'worklet';
  return MIX.swirl + (n > 1 ? (i / (n - 1)) * MIX.spread : 0);
};

/** Places dans l'image de la marmite (carrée), de 0 à 1 : elles viennent du rendu 3D. */
export const POT = { base: 0.68, broth: 0.447, brothWidth: 0.578, brothFlat: 0.332, rim: 0.307 } as const;

export type Stage = {
  /** Centre de la ronde et ouverture de la marmite, à l'écran. */
  cx: number; cy: number; rx: number; ry: number; mouth: number;
  /** Marmite : côté de l'image et coin haut. */
  pot: number; potLeft: number; potTop: number;
};

/** Ce qui bouge en continu, calculé une seule fois par image sur le fil d'interface. */
export type Clock = {
  /** Angle de la ronde, temps écoulé, et temps depuis le début du mélange (-1 : pas commencé). */
  phase: SharedValue<number>; time: SharedValue<number>; mix: SharedValue<number>;
  /** 0 à 1 : plus il y a d'aliments, plus ça bouge. */
  energy: SharedValue<number>;
  /** Coup donné à chaque toucher. */
  beat: SharedValue<number>;
};
