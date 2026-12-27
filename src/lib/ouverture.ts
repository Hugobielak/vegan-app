import { useSyncExternalStore } from 'react';

/** Au-delà, l'app s'ouvre même si l'image n'est pas prête. */
export const LONGEST_WAIT = 1500;

let ready = false;
const listeners = new Set<() => void>();
const get = () => ready;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** La première assiette de l'accueil est affichée : l'écran de lancement peut partir. */
export function plateShown() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

export const usePlateShown = () => useSyncExternalStore(subscribe, get, get);
