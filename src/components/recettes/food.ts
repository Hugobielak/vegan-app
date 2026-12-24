import { FOODS, foodOf } from '@/components/Food3D';
import type { Food } from './Cocotte';

/** Aliments en 3D trouvés d'après le nom. Un ingrédient sans image reste simplement écrit, et deux tomates différentes ne comptent qu'une fois. */
export function foodsOf(ingredients: { name: string }[]): Food[] {
  const ids = ingredients.map(({ name }) => foodOf(name)).filter((id) => id !== null);
  return [...new Set(ids)].map((id) => ({ name: id, image: FOODS[id].awake }));
}
