import { useSyncExternalStore } from 'react';
import { readLocal, writeLocal } from './storage';

/** Petit état partagé entre les écrans et gardé sur le téléphone. */
export function createLocalStore<T>(key: string, initial: T) {
  let state = readLocal<T>(key, initial);
  const listeners = new Set<() => void>();
  const get = () => state;
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  return {
    get,
    set(next: T) {
      state = next;
      writeLocal(key, next);
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, get, get),
  };
}
