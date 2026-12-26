import { foodOf, type FoodId } from '@/components/Food3D';
import type { OffProduct } from './openFoodFacts';
import { allRecipes, type Recipe } from './recipes';
import { foodsOf } from './melange';

/** Familles d'Open Food Facts qui correspondent à un aliment du mélangeur, la plus précise d'abord. */
const FAMILIES: [string, FoodId][] = [
  ['en:gnocchi', 'pates'], ['en:rice-noodles', 'nouilles'], ['en:noodles', 'nouilles'], ['en:pastas', 'pates'], ['en:rices', 'riz'], ['en:couscous', 'semoule'], ['en:quinoa', 'quinoa'],
  ['en:tofu', 'tofu'], ['en:chickpeas', 'pois-chiches'], ['en:lentils', 'lentilles'], ['en:red-beans', 'haricots'], ['en:white-beans', 'haricots-blancs'],
  ['en:tomato-sauces', 'tomate'], ['en:tomato-purees', 'tomate'], ['en:peeled-tomatoes', 'tomate'], ['en:canned-tomatoes', 'tomate'], ['en:coconut-milks', 'coco'],
  ['en:plant-based-milk-alternatives', 'lait-vegetal'], ['en:rolled-oats', 'avoine'], ['en:oat-flakes', 'avoine'], ['en:dark-chocolates', 'chocolat'], ['en:breads', 'pain'], ['en:wheat-flours', 'farine'], ['en:olives', 'olives'],
];

/** Une recette du carnet à faire avec ce produit, ou null si on ne sait pas quoi proposer d'utile. */
export function recipesWith(carnet: Parameters<typeof allRecipes>[0], product: OffProduct | null, name: string): { food: FoodId; recipes: Recipe[] } | null {
  const tags = product?.categories_tags ?? [];
  const food = FAMILIES.find(([tag]) => tags.includes(tag))?.[1] ?? foodOf(name);
  if (!food) return null;
  const recipes = allRecipes(carnet).filter((r) => foodsOf(r).includes(food)).slice(0, 2);
  return recipes.length === 2 ? { food, recipes } : null;
}
