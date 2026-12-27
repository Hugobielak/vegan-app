import { foodOf } from '@/components/Food3D';
import { normalize } from './courses';
import type { Ingredient } from './quantities';

/** Ce qu'on saupoudre avec la salière, ou qu'on verse avec la burette, et sa couleur dans la marmite. */
export type Seasoning = { kind: 'pluie' | 'filet'; color: string };

const GRAINS: [RegExp, string][] = [
  [/\bsels?\b/, '#FFFFFF'], [/\bpoivre/, '#4A4038'], [/\bcurry|curcuma|garam|ras el hanout/, '#E5A019'], [/paprika/, '#D2492A'], [/piment en flocons|piment doux|cayenne/, '#C8321F'],
  [/cumin/, '#A8763A'], [/cannelle/, '#9A5B2E'], [/muscade/, '#8E6240'], [/origan|thym|romarin|laurier|herbes? de provence/, '#6E8B3D'], [/levure maltee/, '#E9BE4E'],
  [/ail en poudre|oignon en poudre/, '#EFD9A8'], [/\bcacao/, '#6B412A'], [/sucre/, '#FFF6E2'], [/fecule|maizena|levure chimique|bicarbonate/, '#FFFFFF'],
];
const LIQUIDS: [RegExp, string][] = [
  [/huile de sesame/, '#B97A2A'], [/\bhuile/, '#E8B93A'], [/sauce soja|tamari/, '#4A2A1C'], [/vinaigre balsamique/, '#4B2430'], [/vinaigre/, '#E9CF94'], [/sirop/, '#C77E2C'], [/bouillon/, '#D9A441'], [/jus de citron/, '#F2DE6B'],
];

/** Les assaisonnements d'une étape, trois au plus : au-delà, l'animation traînerait. Les aliments du mélangeur tombent déjà en 3D. */
export function seasoningsOf(ingredients: Ingredient[], step: string): Seasoning[] {
  const found: Seasoning[] = [];
  // « Goûte, sale et poivre » : le sel et le poivre ne sont pas toujours dans la liste d'ingrédients.
  const said = normalize(step);
  const names = ingredients.map((i) => i.name);
  for (const [verb, name] of [[/\b(sale|salee|sel|assaisonne)\b/, 'sel'], [/\bpoivre\b/, 'poivre']] as const) if (verb.test(said) && !names.some((n) => normalize(n).includes(name))) names.push(name);
  for (const name of names) {
    const text = normalize(name);
    const liquid = LIQUIDS.find(([r]) => r.test(text));
    if (liquid) found.push({ kind: 'filet', color: liquid[1] });
    else if (!foodOf(name)) for (const [r, color] of GRAINS) if (r.test(text)) found.push({ kind: 'pluie', color });
  }
  return found.slice(0, 3);
}
