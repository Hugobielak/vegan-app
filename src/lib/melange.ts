import { FOOD_IDS, foodOf, type FoodId } from '@/components/Food3D';
import type { Ingredient } from './quantities';
import { allRecipes, inPantry, isStaple, type Recipe } from './recipes';

type Carnet = Parameters<typeof allRecipes>[0];
/** Une recette vue depuis les aliments choisis : ce qui sert, ce qu'il faut acheter, ce qui dort sûrement dans le placard. */
export type Mix = { recipe: Recipe; used: FoodId[]; missing: Ingredient[]; cupboard: Ingredient[] };

const inside = new WeakMap<Recipe, FoodId[]>();
/** Gardé en mémoire : on le demande pour tout le catalogue à chaque aliment touché. */
export function foodsOf(recipe: Recipe): FoodId[] {
  let foods = inside.get(recipe);
  if (!foods) {
    foods = [...new Set(recipe.ingredients.map((i) => foodOf(i.name)).filter((f) => f !== null))];
    inside.set(recipe, foods);
  }
  return foods;
}

function mix(recipe: Recipe, foods: FoodId[], pantry: string[]): Mix {
  const missing: Ingredient[] = [];
  const cupboard: Ingredient[] = [];
  const inside = foodsOf(recipe);
  for (const i of recipe.ingredients) {
    const food = foodOf(i.name);
    if (food && foods.includes(food)) continue;
    (isStaple(i) || inPantry(pantry, i.name) ? cupboard : missing).push(i);
  }
  return { recipe, used: foods.filter((f) => inside.includes(f)), missing, cupboard };
}

/**
 * Les recettes à montrer, la plus proche d'abord : celles qui utilisent le plus d'aliments choisis, puis celles où il manque le moins.
 * Le carnet est petit : on ne renvoie jamais une liste vide, mais on dit toujours ce qui manque.
 */
export function mixRecipes(carnet: Carnet, foods: FoodId[], pantry: string[], limit = 5): Mix[] {
  const all = allRecipes(carnet).map((r) => mix(r, foods, pantry)).filter((m) => m.used.length);
  // Avoir tout compte, mais pas au point de faire passer une recette à un aliment devant celle qui en utilise quatre.
  const score = (m: Mix) => m.used.length * 3 - m.missing.length + (m.missing.length ? 0 : 2);
  return all.sort((a, b) => score(b) - score(a) || a.missing.length - b.missing.length).slice(0, limit);
}

/** Combien de recettes utilisent tous ces aliments, et quels autres aliments vont encore avec. */
export function possibilities(carnet: Carnet, foods: FoodId[]): { count: number; friends: FoodId[] } {
  const fits = allRecipes(carnet).map(foodsOf).filter((inside) => foods.every((f) => inside.includes(f)));
  return { count: fits.length, friends: FOOD_IDS.filter((f) => fits.some((inside) => inside.includes(f))) };
}
