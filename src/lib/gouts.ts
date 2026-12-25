import { normalize } from './courses';
import type { Recipe } from './recipes';
import { createStore } from './store';

/** Ce que la personne a répondu au premier lancement. L'app s'en sert pour les idées du jour et le menu de la semaine. */
export type Reason = 'sante' | 'planete' | 'animaux' | 'budget';
export type Tastes = { reason: Reason | null; minutes: number | null; avoid: string[] };
const store = createStore<Tastes>('gouts.v1', { reason: null, minutes: null, avoid: [] });
export const getTastes = store.get;
export const setTastes = store.set;

/** Aliments qu'on peut écarter, avec le mot à chercher dans les recettes. */
const AVOIDABLE: Record<string, RegExp> = {
  champignon: /champignon|pleurote|shiitake/,
  aubergine: /aubergine/,
  avocat: /avocat/,
  epinards: /epinard/,
  poivron: /poivron/,
  brocoli: /brocoli/,
};

/** Les aliments de la liste présents dans cette recette. */
export function avoidablesIn(r: Recipe) {
  const text = normalize([r.title, ...r.ingredients.map((i) => i.name)].join(' '));
  return Object.keys(AVOIDABLE).filter((k) => AVOIDABLE[k].test(text));
}
export const isDinner = (r: Recipe) => r.tags.includes('plat') || r.tags.includes('soupe');

/** Vrai si la recette tient dans le temps voulu et sans les aliments écartés. */
export function suits(r: Recipe, t: Tastes = store.get()) {
  if (t.minutes !== null && r.minutes !== null && r.minutes > t.minutes) return false;
  if (!t.avoid.length) return true;
  const inside = avoidablesIn(r);
  return !t.avoid.some((a) => inside.includes(a));
}

/** Ce qui compte pour elle passe devant, sans écarter le reste : 0 est le meilleur rang. */
export function affinity(r: Recipe, t: Tastes = store.get()) {
  if (t.reason === 'sante') return r.tags.includes('proteine') ? 0 : 1;
  if (t.reason === 'budget') return (r.price ?? 9) <= 1.5 ? 0 : 1;
  return 0;
}
