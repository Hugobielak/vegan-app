import { createStore } from './store';

/**
 * Ce qui donne envie de revenir : jours actifs, défi du jour, badges, rappel.
 * Principe : encourager sans punir. Un jour manqué ne casse pas la série, et le rappel est toujours facultatif.
 */
export type QuizAnswer = { day: string; saidVegan: boolean; right: boolean };
type Habits = {
  onboarded: boolean;
  days: string[];
  lastQuiz: QuizAnswer | null;
  quizPlayed: number;
  quizRight: number;
  listsDone: number;
  badges: Record<string, string>;
  /** Heure du rappel (« 18:30 »), ou null s'il est éteint. */
  reminder: string | null;
  reminderAsked: boolean;
};

const store = createStore<Habits>('habitudes.v1', {
  onboarded: false, days: [], lastQuiz: null, quizPlayed: 0, quizRight: 0, listsDone: 0, badges: {}, reminder: null, reminderAsked: false,
});
export const useHabits = store.useValue;
export const getHabits = store.get;
const patch = (p: Partial<Habits>) => store.set({ ...store.get(), ...p });

/** Jour local au format AAAA-MM-JJ. */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const withToday = (days: string[]) => (days.includes(dayKey()) ? days : [...days, dayKey()].slice(-400));

/** À appeler après une action utile (scan, article coché, défi). */
export function markActive() {
  const { days } = store.get();
  if (!days.includes(dayKey())) patch({ days: withToday(days) });
}

/** Jours actifs de la série en cours. Un seul jour manqué est pardonné, deux de suite l'arrêtent. */
export function streakOf(days: string[], now = new Date()) {
  const set = new Set(days);
  let count = 0;
  let missed = set.has(dayKey(now)) ? 0 : -1; // la journée en cours n'est pas encore « manquée »
  for (let i = 0; missed < 2; i++) {
    if (set.has(dayKey(addDays(now, -i)))) {
      count++;
      missed = 0;
    } else missed++;
  }
  return count;
}

/** La plus longue série jamais faite : une médaille méritée attend d'être ouverte, même si la série s'arrête. */
export const bestStreakOf = (days: string[]) => Math.max(0, ...days.map((d) => streakOf(days, new Date(`${d}T12:00:00`))));

/** Les 7 jours de la semaine en cours, lundi d'abord. */
export function weekOf(days: string[], now = new Date()) {
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((letter, i) => {
    const key = dayKey(addDays(monday, i));
    return { letter, active: days.includes(key), today: key === dayKey(now) };
  });
}

export const finishOnboarding = () => patch({ onboarded: true });
/** Rejoue le premier lancement. Les recettes, les scans et les médailles ne bougent pas. */
export const replayOnboarding = () => patch({ onboarded: false });

export function answerQuiz(saidVegan: boolean, right: boolean) {
  const h = store.get();
  if (h.lastQuiz?.day === dayKey()) return;
  patch({ lastQuiz: { day: dayKey(), saidVegan, right }, quizPlayed: h.quizPlayed + 1, quizRight: h.quizRight + (right ? 1 : 0), days: withToday(h.days) });
}

export const listFinished = () => patch({ listsDone: store.get().listsDone + 1 });
export const setReminder = (reminder: string | null) => patch({ reminder, reminderAsked: true });
export const dismissReminder = () => patch({ reminderAsked: true });
export const unlockBadges = (ids: string[]) => patch({ badges: { ...store.get().badges, ...Object.fromEntries(ids.map((id) => [id, dayKey()])) } });
