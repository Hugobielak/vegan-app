import { foodOf, type FoodId } from '@/components/Food3D';

/** Aliments en 3D trouvés d'après le nom. Un ingrédient sans image reste simplement écrit, et deux tomates différentes ne comptent qu'une fois. */
export const foodsOf = (ingredients: { name: string }[]): FoodId[] => [...new Set(ingredients.map(({ name }) => foodOf(name)).filter((id) => id !== null))];
