import type { OffProduct } from './openFoodFacts';

export type Alternative = { item: string; tip: string };

// Du plus précis au plus général : un skyr est classé à la fois « yaourts », « fromages » et « produits laitiers ».
const RULES: [string[], Alternative][] = [
  [['chocolate-spreads', 'hazelnut-spreads', 'cocoa-and-hazelnuts-spreads'], { item: 'Pâte à tartiner vegan', tip: 'Beaucoup de pâtes à tartiner au chocolat noir se passent de lait.' }],
  [['ice-creams', 'ice-creams-and-sorbets'], { item: 'Sorbet', tip: 'Les sorbets plein fruit sont presque toujours sans lait.' }],
  [['yogurts', 'skyrs', 'dairy-desserts', 'fermented-dairy-desserts'], { item: 'Yaourt au soja', tip: 'Nature, il a autant de protéines qu’un yaourt classique.' }],
  [['cheeses'], { item: 'Fromage végétal', tip: 'Pour gratiner, essaie aussi la levure maltée : goût fromager garanti.' }],
  [['butters'], { item: 'Margarine végétale', tip: 'Même quantité que le beurre en pâtisserie. Vérifie «\u00A0sans lait\u00A0».' }],
  [['creams'], { item: 'Crème de soja', tip: 'Elle s’utilise comme la crème liquide, chaude ou froide.' }],
  [['milks'], { item: 'Lait d’avoine', tip: 'Il mousse bien et reste doux dans le café.' }],
  [['mayonnaises'], { item: 'Mayonnaise végétale', tip: 'Ou maison : lait de soja, huile et moutarde, au mixeur.' }],
  [['honeys'], { item: 'Sirop d’agave', tip: 'Il sucre un peu plus que le miel : mets-en un peu moins.' }],
  [['eggs'], { item: 'Tofu soyeux', tip: 'Émietté à la poêle avec du curcuma, il fait de très bons «\u00A0œufs\u00A0» brouillés.' }],
  [['candies', 'confectioneries', 'marshmallows'], { item: 'Bonbons à la pectine', tip: 'Cherche «\u00A0pectine\u00A0» ou «\u00A0amidon\u00A0» à la place de la gélatine.' }],
  [['chocolates'], { item: 'Chocolat noir', tip: 'À partir de 70 %, il contient rarement du lait.' }],
  [['biscuits', 'cakes', 'biscuits-and-cakes'], { item: 'Biscuits vegan', tip: 'Certains biscuits très connus sont vegan sans le dire : scanne-les.' }],
  [['fishes', 'seafood', 'fishes-and-their-products'], { item: 'Tofu aux algues', tip: 'Les algues apportent le goût de la mer.' }],
  [['meats', 'meats-and-their-products', 'sausages', 'hams', 'prepared-meats'], { item: 'Tofu fumé', tip: 'En dés, bien doré à la poêle, il remplace les lardons.' }],
  [['dairies'], { item: 'Lait d’avoine', tip: 'Une base végétale marche dans presque toutes les recettes.' }],
];

export function alternativeFor(p: OffProduct): Alternative | null {
  const tags = new Set(p.categories_tags ?? []);
  return RULES.find(([keys]) => keys.some((k) => tags.has(`en:${k}`)))?.[1] ?? null;
}
