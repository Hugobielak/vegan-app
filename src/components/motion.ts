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
const free = () => windows === 0;

/** Vrai quand l'écran est affiché et qu'aucune fenêtre n'est posée dessus. */
export function useScreenMotion() {
  const clear = useSyncExternalStore(listen, free, free);
  return useIsFocused() && clear;
}
