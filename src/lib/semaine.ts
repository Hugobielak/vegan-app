import { addFromRecipe } from './courses';
import { affinity, suits } from './gouts';
import { addDays, dayKey } from './habits';
import { scale } from './quantities';
import { CATALOGUE } from '@/data/catalogue';
import { findRecipe, inPantry, isStaple, servingsFor, type useCarnet, type Recipe } from './recipes';
import { createStore } from './store';

type Carnet = ReturnType<typeof useCarnet>;
/** Un dîner par jour : « 2026-12-24 » → identifiant de recette. Gardé sur le téléphone. */
type Semaine = Record<string, string>;
const store = createStore<Semaine>('semaine.v1', {});
export const useSemaine = store.useValue;

const NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export type Day = { key: string; name: string; short: string; date: number; today: boolean; recipe: Recipe | undefined };

/** Les sept prochains jours, aujourd'hui compris. */
export function weekAhead(menu: Semaine, carnet: Carnet, now: Date): Day[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i);
    const key = dayKey(d);
    const name = NAMES[d.getDay()];
    return { key, name, short: name.slice(0, 3), date: d.getDate(), today: i === 0, recipe: menu[key] ? findRecipe(carnet, menu[key]) : undefined };
  });
}

/** Change un jour, et oublie les jours passés au passage. */
export function planDay(key: string, recipeId: string | null) {
  const today = dayKey();
  const next = Object.fromEntries(Object.entries(store.get()).filter(([k]) => k >= today && k !== key));
  store.set(recipeId ? { ...next, [key]: recipeId } : next);
}

/** Pose ces recettes sur les prochains soirs libres. Renvoie le nombre de recettes posées. */
export function planRecipes(recipes: Recipe[], carnet: Carnet, now = new Date()) {
  const planned = new Set(weekAhead(store.get(), carnet, now).map((d) => d.recipe?.id));
  const free = weekAhead(store.get(), carnet, now).filter((d) => !d.recipe);
  const queue = recipes.filter((r) => !planned.has(r.id)).slice(0, free.length);
  queue.forEach((r, i) => planDay(free[i].key, r.id));
  return queue.length;
}

/** Des dîners pour cette semaine : d'abord ce que tu as gardé, puis le catalogue, dans un ordre qui change chaque jour. */
export function suggestions(menu: Semaine, carnet: Carnet, now: Date): Recipe[] {
  const planned = new Set(Object.values(menu));
  const day = Math.floor(now.getTime() / 86_400_000);
  const rank = (r: Recipe) => ((CATALOGUE.indexOf(r) + 1) * 6151 + day * 7877) % 1013;
  const order = (r: Recipe) => Number(!suits(r)) * 2 + affinity(r);
  const dinner = (r: Recipe) => r.source === 'manuel' || r.tags.includes('plat') || r.tags.includes('soupe');
  const mine = [...carnet.saved.map((id) => findRecipe(carnet, id)).filter((r) => !!r), ...carnet.mine].filter(dinner);
  const rest = CATALOGUE.filter((r) => dinner(r) && !carnet.saved.includes(r.id)).sort((a, b) => order(a) - order(b) || rank(a) - rank(b));
  return [...new Set([...mine, ...rest])].filter((r) => !planned.has(r.id));
}

/** Remplit les soirs libres. Au plus trois plats gardés : le reste fait découvrir. */
export function completeWeek(carnet: Carnet, now = new Date()) {
  const all = suggestions(store.get(), carnet, now);
  const known = all.filter((r) => r.source === 'manuel' || carnet.saved.includes(r.id)).slice(0, 3);
  const fresh = all.filter((r) => r.source === 'catalogue' && !carnet.saved.includes(r.id));
  const mixed = fresh.flatMap((r, i) => (known[i] ? [known[i], r] : [r]));
  return planRecipes(mixed, carnet, now);
}

/** Envoie les ingrédients d'un menu dans les courses, sauf ce qui est déjà au placard. Un plat prévu deux fois compte double. */
export function shopFor(recipes: Recipe[], household: number | undefined, pantry: string[]) {
  const times = new Map<Recipe, number>();
  recipes.forEach((r) => times.set(r, (times.get(r) ?? 0) + 1));
  times.forEach((n, r) => {
    const factor = (servingsFor(r, household) / r.servings) * n;
    addFromRecipe(r.id, r.ingredients.filter((i) => !(isStaple(i) && inPantry(pantry, i.name))).map((i) => scale(i, factor)));
  });
}
