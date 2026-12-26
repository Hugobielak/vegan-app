import { createContext, useSyncExternalStore } from 'react';
import { useIsFocused } from 'expo-router';

/** Faux quand l'écran est caché : les animations en boucle se mettent en pause (batterie). */
export const MotionContext = createContext(true);

let windows = 0;
const listeners = new Set<() => void>();
const change = (by: number) => {
  windows += by;
  listeners.forEach((l) => l());
};

/** Une fenêtre s'ouvre : tout ce qui bouge derrière s'arrête, pour qu'elle soit la seule à animer. Rend de quoi relancer. */
export const holdMotion = () => {
  change(1);
  return () => change(-1);
};
const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Le temps que l'iPhone retire une fenêtre avant d'en accepter une autre. */
const GAP = 80;
/**
 * L'iPhone n'affiche qu'une fenêtre à la fois : une deuxième ouverte trop tôt n'apparaît jamais.
 * Appelle `open` tout de suite si la place est libre, sinon dès qu'elle se libère. Rend de quoi annuler.
 */
export function whenClear(open: () => void) {
  if (windows === 0) {
    open();
    return () => {};
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = listen(() => {
    clearTimeout(timer);
    if (windows === 0) timer = setTimeout(() => { stop(); open(); }, GAP);
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}
const free = () => windows === 0;

/** Vrai quand l'écran est affiché et qu'aucune fenêtre n'est posée dessus. */
export function useScreenMotion() {
  const clear = useSyncExternalStore(listen, free, free);
  return useIsFocused() && clear;
}
