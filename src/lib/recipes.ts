import type { ImageSource } from 'expo-image';
import { CATALOGUE } from '@/data/catalogue';
import { normalize } from './courses';
import { affinity, suits } from './gouts';
import { markActive } from './habits';
import { createStore } from './store';
import { deletePhoto, photoSource } from './photos';
import { KITCHEN_ONLY, type Ingredient } from './quantities';

export type Tag = 'plat' | 'soupe' | 'salade' | 'dejeuner' | 'sucre' | 'rapide' | 'budget' | 'proteine';
export type Step = { text: string; seconds: number | null };
export type Recipe = {
  id: string; title: string; pitch: string | null;
  /** Image de l'app, nom de fichier d'une photo du téléphone, ou rien. */
  photo: ImageSource | string | null;
  minutes: number | null; servings: number;
  /** Par portion, estimés. Vides pour les recettes personnelles. */
  price: number | null; protein: number | null;
  tags: Tag[]; source: 'catalogue' | 'manuel'; ingredients: Ingredient[]; steps: Step[]; createdAt: number;
  /** Page d'où vient une recette importée. */
  link?: string;
};

/**
 * Le carnet vit sur le téléphone : il marche sans réseau et sans compte.
 * La sauvegarde dans les tables `recipes` et `saved_recipes` viendra avec la sauvegarde du compte.
 */
/** Un plat cuisiné, avec sa photo si la personne en a pris une. */
export type Cooked = { id: string; at: number; photo?: string };
type Carnet = { mine: Recipe[]; saved: string[]; cooked: Cooked[] };
const store = createStore<Carnet>('carnet.v1', { mine: [], saved: [], cooked: [] });

export const useCarnet = store.useValue;
export const allRecipes = (c: Carnet) => [...c.mine, ...CATALOGUE];
export const findRecipe = (c: Carnet, id: string) => allRecipes(c).find((r) => r.id === id);
export const timesCooked = (c: Carnet, id: string) => c.cooked.filter((k) => k.id === id).length;
export const recipePhoto = (r: Recipe) => (typeof r.photo === 'string' ? photoSource(r.photo) : r.photo);

export function toggleSaved(id: string) {
  const c = store.get();
  store.set({ ...c, saved: c.saved.includes(id) ? c.saved.filter((s) => s !== id) : [id, ...c.saved] });
}

export function keepRecipe(id: string) {
  if (!store.get().saved.includes(id)) toggleSaved(id);
}

export function markCooked(id: string) {
  const c = store.get();
  store.set({ ...c, cooked: [{ id, at: Date.now() }, ...c.cooked] });
  markActive();
}

/** Ajoute (ou remplace) la photo du dernier plat cuisiné avec cette recette. */
export function photographCooked(id: string, photo: string) {
  const c = store.get();
  const last = c.cooked.find((k) => k.id === id);
  if (!last) return;
  if (last.photo) deletePhoto(last.photo);
  store.set({ ...c, cooked: c.cooked.map((k) => (k === last ? { ...k, photo } : k)) });
}

export function saveMine(recipe: Omit<Recipe, 'id' | 'createdAt' | 'source'>, id?: string): string {
  const c = store.get();
  const before = id ? c.mine.find((r) => r.id === id) : undefined;
  if (before) {
    if (typeof before.photo === 'string' && before.photo !== recipe.photo) deletePhoto(before.photo);
    store.set({ ...c, mine: c.mine.map((r) => (r === before ? { ...before, ...recipe } : r)) });
    return before.id;
  }
  const createdAt = Date.now();
  const created: Recipe = { ...recipe, id: `m-${createdAt.toString(36)}`, source: 'manuel', createdAt };
  store.set({ ...c, mine: [created, ...c.mine] });
  return created.id;
}

export function removeMine(id: string) {
  const c = store.get();
  const recipe = c.mine.find((r) => r.id === id);
  if (typeof recipe?.photo === 'string') deletePhoto(recipe.photo);
  c.cooked.forEach((k) => { if (k.id === id && k.photo) deletePhoto(k.photo); });
  store.set({ mine: c.mine.filter((r) => r.id !== id), saved: c.saved.filter((s) => s !== id), cooked: c.cooked.filter((k) => k.id !== id) });
}

export type Filter = 'tout' | 'gardees' | 'miennes' | 'rapide' | 'budget' | 'proteine' | 'dejeuner' | 'salade' | 'soupe' | 'sucre';
export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'tout', label: 'Tout' },
  { value: 'gardees', label: 'Gardées' },
  { value: 'miennes', label: 'Mes recettes' },
  { value: 'rapide', label: 'Rapides' },
  { value: 'budget', label: 'Petit budget' },
  { value: 'proteine', label: 'Protéinées' },
  { value: 'dejeuner', label: 'Brunch' },
  { value: 'salade', label: 'Salades' },
  { value: 'soupe', label: 'Soupes' },
  { value: 'sucre', label: 'Sucré' },
];

/** Cherche dans le titre et les ingrédients : « tofu épinards » trouve ce qu'on peut cuisiner avec. */
export function searchRecipes(c: Carnet, filter: Filter, query: string): Recipe[] {
  const words = normalize(query).split(/[\s,]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w));
  return allRecipes(c).filter((r) => {
    if (filter === 'gardees' && !c.saved.includes(r.id)) return false;
    if (filter === 'miennes' && r.source !== 'manuel') return false;
    if (filter === 'rapide' && !(r.minutes !== null && r.minutes <= 20)) return false;
    if (filter !== 'tout' && filter !== 'gardees' && filter !== 'miennes' && filter !== 'rapide' && !r.tags.includes(filter)) return false;
    const text = normalize([r.title, ...r.ingredients.map((i) => i.name)].join(' '));
    return words.every((w) => text.includes(w));
  });
}

const dayNumber = (d: Date) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() / 86_400_000);

/** Un ordre du catalogue propre à chaque jour. */
export function dayRank(date: Date) {
  const day = dayNumber(date);
  return (r: Recipe) => ((CATALOGUE.indexOf(r) + 1) * 7919 + day * 104_729) % 1009;
}

/** Idées du jour : les mêmes toute la journée, différentes demain. Ce qui te va d'abord, puis les plats, puis le reste. */
export function ideasOfTheDay(c: Carnet, date: Date, count = 7, opens?: (r: Recipe) => boolean): Recipe[] {
  // En version gratuite, le choix est court : les recettes déjà gardées restent, mais passent après les autres.
  const pool = CATALOGUE.filter((r) => (opens ? opens(r) : !c.saved.includes(r.id)));
  const rank = dayRank(date);
  const order = (r: Recipe) => Number(!suits(r)) * 4 + Number(!r.tags.includes('plat')) * 2 + affinity(r) + Number(c.saved.includes(r.id)) * 8;
  return pool.sort((a, b) => order(a) - order(b) || rank(a) - rank(b)).slice(0, count);
}

/** Un plat se règle sur la taille du foyer ; un gâteau garde ses parts. */
export const servingsFor = (r: Recipe, household: number | undefined) => (household && household > 1 && !r.tags.includes('sucre') ? household : r.servings);
/** Prix estimé d'un menu entier, pour tout le foyer. */
export const menuPrice = (list: Recipe[], household: number | undefined) => list.reduce((sum, r) => sum + (r.price ?? 0) * servingsFor(r, household), 0);

export const euros = (n: number) => `${n.toFixed(2).replace('.', ',')}\u00A0€`;

export function duration(minutes: number) {
  if (minutes < 60) return `${minutes}\u00A0min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}\u00A0h${rest ? `\u00A0${String(rest).padStart(2, '0')}` : ''}`;
}

/** « Huile d'olive » n'est pas une olive, « pomme de terre » n'est pas une pomme : ces noms comptent pour un seul mot. */
const COMPOUNDS: [RegExp, string][] = [
  [/huile d.olive/g, 'huile'], [/pommes? de terre/g, 'pommedeterre'], [/noix de coco/g, 'noixdecoco'], [/petits pois/g, 'petitpois'], [/pois chiches?/g, 'poischiche'],
];
const wordsOf = (text: string) => COMPOUNDS.reduce((t, [from, to]) => t.replace(from, to), normalize(text)).split(/[^a-z]+/).map((w) => w.replace(/[sx]$/, ''));
const nameWords = (name: string) => wordsOf(name).filter((w) => w.length > 2 && w !== 'petite' && w !== 'petit' && w !== 'boite');

/** Ingrédients cités dans une étape, pour les montrer pendant la cuisson. */
export function ingredientsOfStep(recipe: Recipe, text: string): Ingredient[] {
  const words = new Set(wordsOf(text));
  // « Sale et poivre », « eau salée » : le sel est bien utilisé à cette étape.
  if (words.has('sale') || words.has('salee')) words.add('sel');
  const cited = recipe.ingredients.map((item) => ({ item, name: nameWords(item.name) })).filter(({ name }) => name.length > 0 && words.has(name[0]));
  // Deux ingrédients qui commencent pareil (haricots verts, haricots blancs) : le deuxième mot départage, s'il est écrit.
  // Sinon, « le sucre » désigne le sucre tout court, pas le sucre glace.
  const rank = (name: string[]) => (name.length > 1 && words.has(name[1]) ? 2 : name.length === 1 ? 1 : 0);
  return cited.filter(({ name }) => !cited.some((o) => o.name[0] === name[0] && rank(o.name) > rank(name))).map(({ item }) => item);
}

/**
 * Le placard : huile, sel, épices… Cochés une fois, ils le restent pour toutes les recettes.
 * Le frais (tofu, légumes) n'y va jamais, il faut le racheter.
 */
const pantry = createStore<string[]>('placard.v1', []);
export const usePantry = pantry.useValue;
/** Produits de base, quelle que soit leur quantité : « Sel et poivre » n'a pas d'unité, le bouillon se compte en litres. */
const BASICS = /^(sel|fleur de sel|poivre|sucre|huile|bouillon|levure chimique|bicarbonate|laurier)\b/;
export const isStaple = ({ unit, name }: Ingredient) => (unit !== null && KITCHEN_ONLY.has(unit) && unit !== 'poignée' && unit !== 'morceau') || BASICS.test(normalize(name));
export const inPantry = (list: string[], name: string) => list.includes(normalize(name));
export function togglePantry(name: string) {
  const key = normalize(name);
  const list = pantry.get();
  pantry.set(list.includes(key) ? list.filter((n) => n !== key) : [...list, key]);
}
