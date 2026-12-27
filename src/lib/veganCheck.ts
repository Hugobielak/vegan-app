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
  ['gelatine|feuille de gelatine', 'Agar-agar'],
  ['meringue', 'Meringue à l’aquafaba'],
  ['biscuit a la cuillere|boudoir|genoise', 'Biscuits vegan'],
  ['creme anglaise|creme patissiere|chantilly', 'Crème de soja'],
  ['parmesan|gruyere|emmental|comte|pecorino', 'Levure maltée'],
  ['mozzarella|feta|chevre|ricotta|mascarpone|cheddar|fromage|roquefort|brie|camembert', 'Fromage végétal'],
  ['boeuf|lapin|viande|steak|viande hachee|veau|agneau|chair a saucisse', 'Protéines de soja'],
  ['poule|poulet|dinde|escalope|canard|blanc de poulet', 'Tofu ferme'],
  ['lardon|allumette de lardon|allumette de bacon|jambon|bacon|porc|chorizo|saucisse|saucisson|merguez', 'Tofu fumé'],
  ['saumon|thon|cabillaud|poisson|crevette|gambas|saint.jacques|calamar|truite|colin|anchois|sardine|surimi|moule', 'Tofu fumé'],
  ['sauce nuoc mam|nuoc mam|sauce poisson|sauce d.huitre', 'Sauce soja'],
];
const PLANT = /vegeta|vegan|soja|avoine|amande|coco|cajou|cacahuete|cacao|noisette|(?<![a-z])riz(?![a-z])|tofu|seitan|lentille|pois |sans |simili|faux|karite|epeautre|chataigne|legume|tournesol|bouillon|haricot|patate|marron|aquafaba/;

/** Un bouillon de volaille ou un fond de veau ne sont pas végétaux, même si « bouillon » l'est d'habitude. */
const BROTH = /(bouillon|fond|fumet)s? .*(boeuf|poule|volaille|veau|poisson|crustace)/;
/** Ce qui précède le vrai nom sur les sites de recettes : « Petit pot de crème », « Filets de saumon ». */
const BEFORE = /^(?:(?:petit|gros|grosse|beau|belle|bon|bonne|quelque|pot|brique|briquette|boule|morceau|filet|pave|cuisse|tranche|noix|copeau|reste|bloc|bol)[sx]? (?:de |d'|du )?)+/;
const RULES = SWAPS.map(([words, swap]) => [new RegExp(`^(?:${words.replace(/([a-z])(?=[ |]|$)/g, '$1[sx]?')})(?![a-z])`), swap] as const);

/** Renvoie un remplaçant si l'ingrédient est d'origine animale, sinon null. Volontairement prudent : en cas de doute, on ne dit rien. */
export function veganSwap(name: string): string | null {
  const text = normalize(name);
  if (BROTH.test(text)) return 'Bouillon de légumes';
  if (PLANT.test(text)) return null;
  const core = text.replace(BEFORE, '');
  return RULES.find(([rule]) => rule.test(text) || rule.test(core))?.[1] ?? null;
}
