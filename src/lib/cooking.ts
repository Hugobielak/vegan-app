import { useEffect, useState } from 'react';
import { createStore } from './store';
import { syncTimerAlerts } from './timerAlerts';

/**
 * Recette en cours. Gardée sur le téléphone : on peut répondre à un appel ou aller voir ses courses, puis reprendre au même endroit.
 * Un minuteur retient son heure de fin, donc il reste juste même si l'app passe en arrière-plan.
 */
export type Timer = { step: number; total: number; endsAt: number | null; left: number; rung: boolean };
export type Cooking = { recipeId: string; servings: number; step: number; timers: Timer[]; at: number };

const store = createStore<Cooking | null>('cuisine.v1', null);
export const useCooking = store.useValue;

const patch = (change: Partial<Cooking>) => {
  const c = store.get();
  if (!c) return;
  store.set({ ...c, ...change, at: Date.now() });
  if (change.timers) syncTimerAlerts(change.timers);
};

/** Démarre, ou reprend si c'est la même recette. */
export function startCooking(recipeId: string, servings: number) {
  const c = store.get();
  if (c?.recipeId === recipeId && isFresh(c)) return patch({ servings });
  store.set({ recipeId, servings, step: 0, timers: [], at: Date.now() });
  syncTimerAlerts([]);
}

export const goToStep = (step: number) => patch({ step });
export function stopCooking() {
  store.set(null);
  syncTimerAlerts([]);
}
/** Au-delà de six heures, on ne propose plus de reprendre. */
export const isFresh = (c: Cooking, now = Date.now()) => now - c.at < 6 * 3_600_000;

const setTimer = (step: number, change: (t: Timer) => Timer) => patch({ timers: store.get()?.timers.map((t) => (t.step === step ? change(t) : t)) });

export function startTimer(step: number, seconds: number) {
  const others = store.get()?.timers.filter((t) => t.step !== step) ?? [];
  patch({ timers: [...others, { step, total: seconds, endsAt: Date.now() + seconds * 1000, left: seconds, rung: false }] });
}
export const pauseTimer = (step: number) => setTimer(step, (t) => ({ ...t, left: secondsLeft(t, Date.now()), endsAt: null }));
export const resumeTimer = (step: number) => setTimer(step, (t) => ({ ...t, endsAt: Date.now() + t.left * 1000 }));
export const addMinute = (step: number) =>
  setTimer(step, (t) => {
    const left = secondsLeft(t, Date.now()) + 60;
    return { ...t, total: Math.max(t.total, left), left, endsAt: t.endsAt === null ? null : Date.now() + left * 1000, rung: false };
  });
export const clearTimer = (step: number) => patch({ timers: store.get()?.timers.filter((t) => t.step !== step) });
export const markRung = (step: number) => setTimer(step, (t) => ({ ...t, rung: true }));

export const secondsLeft = (t: Timer, now: number) => (t.endsAt === null ? t.left : Math.max(0, Math.ceil((t.endsAt - now) / 1000)));

export function clock(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** L'heure, rafraîchie seulement pendant qu'un minuteur tourne. */
export function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  return now;
}
