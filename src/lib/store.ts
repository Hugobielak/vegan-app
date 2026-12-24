import { useSyncExternalStore } from 'react';
import { readLocal, writeLocal } from './storage';

/** Petit état partagé entre les écrans et gardé sur le téléphone. */
export function createStore<T>(key: string, initial: T) {
  let value = readLocal<T>(key, initial);
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const get = () => value;
  return {
    get,
    set(next: T) {
      value = next;
      writeLocal(key, next);
      listeners.forEach((l) => l());
    },
    useValue: () => useSyncExternalStore(subscribe, get, get),
  };
}
