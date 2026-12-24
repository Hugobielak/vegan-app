import { normalize } from './courses';

/** Ingrédients d'origine animale les plus courants en cuisine, et par quoi les remplacer. */
const SWAPS: [words: string, swap: string][] = [
  ['lait', 'Lait d’avoine'],
  ['beurre', 'Margarine végétale'],
  ['creme|creme fraiche|creme liquide', 'Crème de soja'],
  ['yaourt|yahourt|skyr|fromage blanc|petit suisse', 'Yaourt de soja'],
  ['oeuf|blanc d.oeuf|jaune d.oeuf', 'Tofu soyeux'],
  ['miel', 'Sirop d’agave'],
  ['chocolat au lait|chocolat blanc', 'Chocolat noir'],
  ['gelatine', 'Agar-agar'],
  ['parmesan|gruyere|emmental|comte|pecorino', 'Levure maltée'],
  ['mozzarella|feta|chevre|ricotta|mascarpone|cheddar|fromage|roquefort|brie|camembert', 'Fromage végétal'],
  ['boeuf|viande|steak|viande hachee|veau|agneau|chair a saucisse', 'Protéines de soja'],
  ['poulet|dinde|escalope|canard|blanc de poulet', 'Tofu ferme'],
  ['lardon|jambon|bacon|porc|chorizo|saucisse|saucisson|merguez', 'Tofu fumé'],
  ['saumon|thon|cabillaud|poisson|crevette|anchois|sardine|surimi|moule', 'Tofu fumé'],
  ['sauce nuoc mam|nuoc mam|sauce poisson|sauce d.huitre', 'Sauce soja'],
];
const PLANT = /vegeta|vegan|soja|avoine|amande|coco|cajou|cacahuete|cacao|noisette|(?<![a-z])riz(?![a-z])|tofu|seitan|lentille|pois |sans |simili|faux|karite|epeautre|chataigne|legume|tournesol|bouillon|haricot|patate/;

/** Renvoie un remplaçant si l'ingrédient est d'origine animale, sinon null. Volontairement prudent : en cas de doute, on ne dit rien. */
export function veganSwap(name: string): string | null {
  const text = normalize(name);
  if (PLANT.test(text)) return null;
  for (const [words, swap] of SWAPS) {
    if (new RegExp(`^(?:${words})(?:s|x)?(?![a-z])`).test(text)) return swap;
  }
  return null;
}
