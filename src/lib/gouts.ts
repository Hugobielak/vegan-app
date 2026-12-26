import { normalize } from './courses';
import type { Recipe } from './recipes';
import { createStore } from './store';

/** Ce que la personne a répondu au premier lancement. L'app s'en sert pour les idées du jour et le menu de la semaine. */
export type Tastes = { minutes: number | null; avoid: string[]; likes: string[] };
const store = createStore<Tastes>('gouts.v2', { minutes: null, avoid: [], likes: [] });
export const getTastes = store.get;
export const setTastes = store.set;
export const useTastes = store.useValue;

/**
 * Ce qu'on peut écarter, avec les mots à chercher dans les ingrédients. Prudent : au doute, la recette est écartée.
 * Ce n'est pas une garantie pour une allergie, et l'accueil le dit.
 */
const AVOIDABLE: Record<string, RegExp> = {
  gluten: /penne|spaghetti|farfalle|fusilli|tagliatelle|nouilles de ble|semoule|boulgour|\bfarine\b(?! de (pois|mais|riz))|chapelure|\bpain|baguette|tortilla|pate a pizza|sauce soja|miso|bouillon|avoine|granola|barbecue|seitan|curry de|levure maltee|biscuit/,
  soja: /soja|tofu|tempeh|miso|edamame|margarine|chocolat|glace vanille|fromage frais/,
  noix: /amande|noix(?! de (coco|muscade))|noisette|pistache|granola|cacahuete|chocolat|glace vanille|fromage frais/,
};

/** Ce que cette recette contient et qu'un régime peut exclure. */
export function avoidablesIn(r: Recipe) {
  const text = r.ingredients.map((i) => normalize(i.name)).join(' | ');
  return Object.keys(AVOIDABLE).filter((k) => AVOIDABLE[k].test(text));
}
export const isDinner = (r: Recipe) => r.tags.includes('plat') || r.tags.includes('soupe');

/** Vrai si la recette tient dans le temps voulu et respecte le régime. */
export function suits(r: Recipe, t: Tastes = store.get()) {
  if (t.minutes !== null && r.minutes !== null && r.minutes > t.minutes) return false;
  if (!t.avoid.length) return true;
  const inside = avoidablesIn(r);
  return !t.avoid.some((a) => inside.includes(a));
}

/** Les plats aimés au premier lancement passent devant, sans écarter le reste : 0 est le meilleur rang. */
export const affinity = (r: Recipe, t: Tastes = store.get()) => Number(!t.likes.includes(r.id));
