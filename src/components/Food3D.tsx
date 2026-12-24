import { Image, type ImageSource } from 'expo-image';
import { normalize } from '@/lib/courses';

/**
 * Les aliments 3D : chacun existe endormi et réveillé, dans le même cadre carré et la même lumière que Brocco.
 * Pour changer un visuel, remplacer ses deux images dans assets/images/aliments (nom.webp et nom-dodo.webp, fond transparent).
 * `tint` est la couleur que l'aliment donne à la marmite.
 */
type Food = { label: string; tint: string; awake: ImageSource; asleep: ImageSource; match: RegExp };
const only = (words: string) => new RegExp(`^(?:petite?s? |grosse?s? |jeunes? )?(?:${words})(?![a-z])`);

const LIST = {
  tomate: { label: 'Tomate', tint: '#E8604A', match: only('(tomates?|puree de tomate|coulis de tomate|pulpe de tomate)'),
    awake: require('../../assets/images/aliments/tomate.webp'), asleep: require('../../assets/images/aliments/tomate-dodo.webp') },
  carotte: { label: 'Carotte', tint: '#F2934A', match: only('carottes?'),
    awake: require('../../assets/images/aliments/carotte.webp'), asleep: require('../../assets/images/aliments/carotte-dodo.webp') },
  oignon: { label: 'Oignon', tint: '#E2A860', match: only('(oignons?|echalotes?)'),
    awake: require('../../assets/images/aliments/oignon.webp'), asleep: require('../../assets/images/aliments/oignon-dodo.webp') },
  ail: { label: 'Ail', tint: '#F3E6D8', match: only('(ail|aulx)'),
    awake: require('../../assets/images/aliments/ail.webp'), asleep: require('../../assets/images/aliments/ail-dodo.webp') },
  avocat: { label: 'Avocat', tint: '#A9C96A', match: only('avocats?'),
    awake: require('../../assets/images/aliments/avocat.webp'), asleep: require('../../assets/images/aliments/avocat-dodo.webp') },
  'pois-chiches': { label: 'Pois chiches', tint: '#EBC98C', match: only('pois chiches?'),
    awake: require('../../assets/images/aliments/pois-chiches.webp'), asleep: require('../../assets/images/aliments/pois-chiches-dodo.webp') },
  champignon: { label: 'Champignon', tint: '#CFA57C', match: only('(champignons?|shiitakes?|pleurotes?)'),
    awake: require('../../assets/images/aliments/champignon.webp'), asleep: require('../../assets/images/aliments/champignon-dodo.webp') },
  'chou-fleur': { label: 'Chou-fleur', tint: '#F4EBD2', match: only('choux?-fleurs?'),
    awake: require('../../assets/images/aliments/chou-fleur.webp'), asleep: require('../../assets/images/aliments/chou-fleur-dodo.webp') },
  aubergine: { label: 'Aubergine', tint: '#8A62B8', match: only('aubergines?'),
    awake: require('../../assets/images/aliments/aubergine.webp'), asleep: require('../../assets/images/aliments/aubergine-dodo.webp') },
  courge: { label: 'Courge', tint: '#EFA85C', match: only('(courges?|potimarrons?|potirons?|butternuts?|citrouilles?)'),
    awake: require('../../assets/images/aliments/courge.webp'), asleep: require('../../assets/images/aliments/courge-dodo.webp') },
  'patate-douce': { label: 'Patate douce', tint: '#E07A56', match: only('patates? douces?'),
    awake: require('../../assets/images/aliments/patate-douce.webp'), asleep: require('../../assets/images/aliments/patate-douce-dodo.webp') },
  poivron: { label: 'Poivron', tint: '#F4B63C', match: only('poivrons?'),
    awake: require('../../assets/images/aliments/poivron.webp'), asleep: require('../../assets/images/aliments/poivron-dodo.webp') },
  epinards: { label: 'Épinards', tint: '#5FA651', match: only('epinards?'),
    awake: require('../../assets/images/aliments/epinards.webp'), asleep: require('../../assets/images/aliments/epinards-dodo.webp') },
  tofu: { label: 'Tofu', tint: '#F8EFD9', match: only('tofu'),
    awake: require('../../assets/images/aliments/tofu.webp'), asleep: require('../../assets/images/aliments/tofu-dodo.webp') },
  pates: { label: 'Pâtes', tint: '#F3CC74', match: only('(pates?(?! (a|de|d))|penne|farfalles?|spaghettis?|fusillis?|coquillettes?|macaronis?|tagliatelles?|linguines?|rigatonis?)'),
    awake: require('../../assets/images/aliments/pates.webp'), asleep: require('../../assets/images/aliments/pates-dodo.webp') },
  riz: { label: 'Riz', tint: '#FBF6EA', match: only('riz'),
    awake: require('../../assets/images/aliments/riz.webp'), asleep: require('../../assets/images/aliments/riz-dodo.webp') },
  nouilles: { label: 'Nouilles', tint: '#F2D48A', match: only('(nouilles?|ramens?|udons?|sobas?|vermicelles?)'),
    awake: require('../../assets/images/aliments/nouilles.webp'), asleep: require('../../assets/images/aliments/nouilles-dodo.webp') },
  lentilles: { label: 'Lentilles', tint: '#EE8A55', match: only('lentilles?'),
    awake: require('../../assets/images/aliments/lentilles.webp'), asleep: require('../../assets/images/aliments/lentilles-dodo.webp') },
  coco: { label: 'Lait de coco', tint: '#FFFDF6', match: only('(lait|creme) de coco'),
    awake: require('../../assets/images/aliments/coco.webp'), asleep: require('../../assets/images/aliments/coco-dodo.webp') },
  citron: { label: 'Citron', tint: '#F8DC5A', match: only('((jus|zeste) de )?citrons?'),
    awake: require('../../assets/images/aliments/citron.webp'), asleep: require('../../assets/images/aliments/citron-dodo.webp') },
  banane: { label: 'Banane', tint: '#F8DE7A', match: only('bananes?'),
    awake: require('../../assets/images/aliments/banane.webp'), asleep: require('../../assets/images/aliments/banane-dodo.webp') },
  chocolat: { label: 'Chocolat', tint: '#7A4B33', match: only('chocolat'),
    awake: require('../../assets/images/aliments/chocolat.webp'), asleep: require('../../assets/images/aliments/chocolat-dodo.webp') },
  concombre: { label: 'Concombre', tint: '#7DB56A', match: only('concombres?'),
    awake: require('../../assets/images/aliments/concombre.webp'), asleep: require('../../assets/images/aliments/concombre-dodo.webp') },
  pomme: { label: 'Pomme', tint: '#BBD66A', match: only('pommes?(?! de terre)'),
    awake: require('../../assets/images/aliments/pomme.webp'), asleep: require('../../assets/images/aliments/pomme-dodo.webp') },
  herbes: { label: 'Herbes fraîches', tint: '#6DB552', match: only('(coriandre|persil|basilic|menthe|ciboulette|aneth|herbes? fraiches?)'),
    awake: require('../../assets/images/aliments/herbes.webp'), asleep: require('../../assets/images/aliments/herbes-dodo.webp') },
  salade: { label: 'Salade', tint: '#A5D56C', match: only('(salades?|laitues?|roquette|mache|mesclun|chou kale|kale)'),
    awake: require('../../assets/images/aliments/salade.webp'), asleep: require('../../assets/images/aliments/salade-dodo.webp') },
  courgette: { label: 'Courgette', tint: '#8CC467', match: only('(courgettes?)'),
    awake: require('../../assets/images/aliments/courgette.webp'), asleep: require('../../assets/images/aliments/courgette-dodo.webp') },
  'pomme-de-terre': { label: 'Pomme de terre', tint: '#E3BE86', match: only('(pommes? de terre)'),
    awake: require('../../assets/images/aliments/pomme-de-terre.webp'), asleep: require('../../assets/images/aliments/pomme-de-terre-dodo.webp') },
  'petits-pois': { label: 'Petits pois', tint: '#8FCB5B', match: only('(petits pois)'),
    awake: require('../../assets/images/aliments/petits-pois.webp'), asleep: require('../../assets/images/aliments/petits-pois-dodo.webp') },
  mais: { label: 'Maïs', tint: '#FBCF4A', match: only('(mais)'),
    awake: require('../../assets/images/aliments/mais.webp'), asleep: require('../../assets/images/aliments/mais-dodo.webp') },
  haricots: { label: 'Haricots', tint: '#BC5148', match: only('(haricots? (rouges?|blancs?|noirs?))'),
    awake: require('../../assets/images/aliments/haricots.webp'), asleep: require('../../assets/images/aliments/haricots-dodo.webp') },
  'chou-rouge': { label: 'Chou rouge', tint: '#9A5BAB', match: only('(choux? rouges?)'),
    awake: require('../../assets/images/aliments/chou-rouge.webp'), asleep: require('../../assets/images/aliments/chou-rouge-dodo.webp') },
  piment: { label: 'Piment', tint: '#E9493F', match: only('(piments?(?! doux))'),
    awake: require('../../assets/images/aliments/piment.webp'), asleep: require('../../assets/images/aliments/piment-dodo.webp') },
  noix: { label: 'Noix', tint: '#C08A55', match: only('(noix(?! de (coco|muscade))|noisettes?|amandes?|cacahuetes?)'),
    awake: require('../../assets/images/aliments/noix.webp'), asleep: require('../../assets/images/aliments/noix-dodo.webp') },
  farine: { label: 'Farine', tint: '#FBF3E2', match: only('(farine)'),
    awake: require('../../assets/images/aliments/farine.webp'), asleep: require('../../assets/images/aliments/farine-dodo.webp') },
  'fruits-rouges': { label: 'Fruits rouges', tint: '#F0596A', match: only('(fraises?|framboises?|myrtilles?|mures?|fruits rouges)'),
    awake: require('../../assets/images/aliments/fruits-rouges.webp'), asleep: require('../../assets/images/aliments/fruits-rouges-dodo.webp') },
} satisfies Record<string, Food>;

export type FoodId = keyof typeof LIST;
export const FOODS: Record<FoodId, Food> = LIST;
/** Vers quoi tend tout mélange : un doré de sauce, jamais un marron terne. */
export const SAUCE = '#F6AE55';
export const FOOD_IDS = Object.keys(LIST) as FoodId[];

/** L'aliment 3D d'un ingrédient (« 400 g de tomates pelées » : tomate), ou null. Attend le nom sans la quantité. */
export function foodOf(name: string): FoodId | null {
  const text = normalize(name);
  return FOOD_IDS.find((id) => FOODS[id].match.test(text)) ?? null;
}

export function Food3D({ id, size, awake = true }: { id: FoodId; size: number; awake?: boolean }) {
  return <Image source={awake ? FOODS[id].awake : FOODS[id].asleep} style={{ width: size, height: size }} contentFit="contain" transition={160} accessible={false} />;
}
