import type { OffProduct } from './openFoodFacts';
import { originsOf, type Origin } from './origins';

export type Alternative = { item: string; tip: string };

// Du plus précis au plus général : un skyr est classé à la fois « yaourts », « fromages » et « produits laitiers ».
// `about` : le conseil parle de cet ingrédient-là. Si le produit est écarté pour autre chose, on écrit un conseil juste.
const RULES: [string[], Alternative & { about?: Origin }][] = [
  [['chocolate-spreads', 'hazelnut-spreads', 'cocoa-and-hazelnuts-spreads'], { item: 'Pâte à tartiner vegan', tip: 'Beaucoup de pâtes à tartiner au chocolat noir se passent de lait.', about: 'lait' }],
  [['ice-creams', 'ice-creams-and-sorbets'], { item: 'Sorbet', tip: 'Les sorbets plein fruit sont presque toujours sans lait.', about: 'lait' }],
  [['yogurts', 'skyrs', 'dairy-desserts', 'fermented-dairy-desserts'], { item: 'Yaourt au soja', tip: 'Nature, il a autant de protéines qu’un yaourt classique.' }],
  [['cheeses'], { item: 'Fromage végétal', tip: 'Pour gratiner, essaie aussi la levure maltée : goût fromager garanti.' }],
  [['butters'], { item: 'Margarine végétale', tip: 'Même quantité que le beurre en pâtisserie. Vérifie «\u00A0sans lait\u00A0».' }],
  [['creams'], { item: 'Crème de soja', tip: 'Elle s’utilise comme la crème liquide, chaude ou froide.' }],
  [['milks'], { item: 'Lait d’avoine', tip: 'Il mousse bien et reste doux dans le café.' }],
  [['mayonnaises'], { item: 'Mayonnaise végétale', tip: 'Ou maison : lait de soja, huile et moutarde, au mixeur.' }],
  [['honeys'], { item: 'Sirop d’agave', tip: 'Il sucre un peu plus que le miel : mets-en un peu moins.' }],
  [['eggs'], { item: 'Tofu soyeux', tip: 'Émietté à la poêle avec du curcuma, il fait de très bons «\u00A0œufs\u00A0» brouillés.' }],
  [['marshmallows'], { item: 'Bonbons à la pectine', tip: 'Cherche «\u00A0pectine\u00A0» ou «\u00A0amidon\u00A0» à la place de la gélatine.', about: 'gelatine' }],
  [['chocolates', 'chocolate-candies'], { item: 'Chocolat noir', tip: 'À partir de 70 %, il contient rarement du lait.', about: 'lait' }],
  [['candies', 'confectioneries'], { item: 'Bonbons à la pectine', tip: 'Cherche «\u00A0pectine\u00A0» ou «\u00A0amidon\u00A0» à la place de la gélatine.', about: 'gelatine' }],
  [['biscuits', 'cakes', 'biscuits-and-cakes'], { item: 'Biscuits vegan', tip: 'Certains biscuits très connus sont vegan sans le dire : scanne-les.' }],
  [['fishes', 'seafood', 'fishes-and-their-products'], { item: 'Tofu aux algues', tip: 'Les algues apportent le goût de la mer.' }],
  [['meats', 'meats-and-their-products', 'sausages', 'hams', 'prepared-meats'], { item: 'Tofu fumé', tip: 'En dés, bien doré à la poêle, il remplace les lardons.' }],
  [['dairies'], { item: 'Lait d’avoine', tip: 'Une base végétale marche dans presque toutes les recettes.' }],
];

const WITHOUT: Record<Origin, string> = {
  lait: 'lait', oeuf: 'œuf', miel: 'miel', cire: 'cire d’abeille (E901)', ruche: 'produit de la ruche', carmin: 'carmin (E120)', laque: 'gomme-laque (E904)', gelatine: 'gélatine', poisson: 'poisson', viande: 'viande',
};
const MORE: Partial<Record<Origin, string>> = {
  cire: 'La cire de carnauba, elle, est végétale.', laque: 'La cire de carnauba, elle, est végétale.', carmin: 'La betterave et le paprika colorent aussi en rouge.',
};

/** « Cherche une version sans gélatine ni cire d’abeille (E901). » */
function without(origins: Origin[]) {
  const words = origins.map((o) => WITHOUT[o]);
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} ni ${words[words.length - 1]}` : words[0];
  const more = origins.length === 1 ? MORE[origins[0]] : undefined;
  return `Cherche une version sans ${list}.${more ? ` ${more}` : ''}`;
}

/** Que prendre à la place, d'après le rayon du produit et ce qui l'écarte vraiment (`culprits` : noms des ingrédients animaux). */
export function alternativeFor(p: OffProduct, culprits: string[]): Alternative | null {
  const tags = new Set(p.categories_tags ?? []);
  const rule = RULES.find(([keys]) => keys.some((k) => tags.has(`en:${k}`)))?.[1];
  if (!rule) return null;
  const { item, tip, about } = rule;
  if (!about) return { item, tip };
  const read = culprits.map(originsOf);
  const origins = [...new Set(read.flat())];
  const known = origins.length > 0 && read.every((o) => o.length > 0);
  if (known && origins.length === 1 && origins[0] === about) return { item, tip };
  // Sans gélatine en cause, la pectine n'est pas la réponse.
  const name = about === 'gelatine' && !origins.includes('gelatine') ? 'Bonbons vegan' : item;
  return { item: name, tip: known ? without(origins) : 'Cherche un logo vegan sur le paquet.' };
}
