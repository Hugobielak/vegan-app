import type { ImageSource } from 'expo-image';
import { normalize } from '@/lib/courses';
import type { Food } from './Cocotte';

/** Aliments en 3D. Ceux du mélangeur s'ajouteront ici ; un ingrédient sans image reste simplement écrit. */
const FOODS: [RegExp, ImageSource][] = [
  [/\btomates?\b/, require('../../../assets/images/cocotte/tomate.webp')],
  [/\bcarottes?\b/, require('../../../assets/images/cocotte/carotte.webp')],
  [/\bchampignons?\b/, require('../../../assets/images/cocotte/champignon.webp')],
];
/** « Concentré de tomate » ou « bouillon de carotte » ne sont pas des légumes entiers. */
const NOT_WHOLE = /concentre|bouillon|coulis|sauce|puree|jus|poudre/;

export function foodsOf(ingredients: { name: string }[]): Food[] {
  return ingredients.flatMap(({ name }) => {
    const text = normalize(name);
    const image = NOT_WHOLE.test(text) ? undefined : FOODS.find(([word]) => word.test(text))?.[1];
    return image ? [{ name, image }] : [];
  });
}
