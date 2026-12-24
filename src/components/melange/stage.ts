import type { SharedValue } from 'react-native-reanimated';

/** Déroulé du mélange, en secondes. Tout se cale dessus : images, vibrations et arrivée de la recette. */
export const MIX = { spoon: 0.15, sink: 0.95, spread: 0.95, dip: 0.6, calm: 2.35, birth: 2.75, end: 4.1 } as const;
export const MAX_FOODS = 8;
/** Largeur d'un aliment dans la marmite, en part de la largeur du décor. */
const FLOAT = 0.156;

/**
 * Places dans le décor (scripts/3d/bol.py), en part de sa largeur et de sa hauteur.
 * Le décor, le bord avant et le liquide viennent de la même caméra : ils se superposent au pixel près.
 */
export const RATIO = 1.62;
export const BOWL = {
  x: 0.5, y: 0.4756, rx: 0.2366, ry: 0.0723, back: 0.3621, front: 0.5135, foot: 0.6335, panel: 0.672,
  rim: [0.2466, 0.4326, 0.7534, 0.655], liquid: [0.2563, 0.4015, 0.7437, 0.5504],
} as const;

export type Stage = {
  width: number; height: number; left: number;
  /** Centre et rayons du liquide, à l'écran. */
  cx: number; cy: number; rx: number; ry: number; food: number;
  /** La caméra s'approche jusque-là pendant le mélange. */
  zoom: number;
};

export function makeStage(screenW: number, screenH: number, inset: number): Stage & { panel: number; back: number } {
  const k = 1 + (inset * 0.8) / (screenW * RATIO * BOWL.y);
  const width = screenW * k;
  const height = width * RATIO;
  return {
    width, height, left: (screenW - width) / 2, cx: screenW / 2, cy: height * BOWL.y, rx: width * BOWL.rx, ry: height * BOWL.ry, food: width * FLOAT,
    zoom: Math.max(1.24, screenH / height + 0.01), panel: height * BOWL.panel, back: height * BOWL.back,
  };
}

/** Moment où le n-ième aliment est avalé par le tourbillon. */
export const sinkAt = (i: number, n: number) => {
  'worklet';
  return MIX.sink + (n > 1 ? (i / (n - 1)) * MIX.spread : MIX.spread * 0.4);
};

/** Montée douce de 0 à 1 entre a et b. */
export const ramp = (x: number, a: number, b: number) => {
  'worklet';
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Ce qui avance en continu, calculé une seule fois par image sur le fil d'interface. */
export type Clock = {
  /** Angle du courant, temps écoulé, et temps depuis le début du mélange (-1 : pas commencé). */
  phase: SharedValue<number>; time: SharedValue<number>; mix: SharedValue<number>;
  /** Force du tourbillon, de 0 à 1. */
  whirl: SharedValue<number>;
};
