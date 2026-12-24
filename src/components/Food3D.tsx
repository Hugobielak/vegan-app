import { Image, type ImageSource } from 'expo-image';
import { FOOD_SIZES } from './foodSizes';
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
  herbes: { label: 'Herbes', tint: '#6DB552', match: only('(coriandre|persil|basilic|menthe|ciboulette|aneth|herbes? fraiches?)'),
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
  noix: { label: 'Noix', tint: '#C08A55', match: only("(noix(?! de (coco|muscade))|noisettes?|amandes?|cacahuetes?|(beurre|puree) (de cacahuetes?|d'amandes?))"),
    awake: require('../../assets/images/aliments/noix.webp'), asleep: require('../../assets/images/aliments/noix-dodo.webp') },
  farine: { label: 'Farine', tint: '#FBF3E2', match: only('(farine)'),
    awake: require('../../assets/images/aliments/farine.webp'), asleep: require('../../assets/images/aliments/farine-dodo.webp') },
  'fruits-rouges': { label: 'Fruits rouges', tint: '#F0596A', match: only('(fraises?|framboises?|groseilles?|fruits rouges)'),
    awake: require('../../assets/images/aliments/fruits-rouges.webp'), asleep: require('../../assets/images/aliments/fruits-rouges-dodo.webp') },
  poireau: { label: 'Poireau', tint: '#B5D98A', match: only('poireaux?'),
    awake: require('../../assets/images/aliments/poireau.webp'), asleep: require('../../assets/images/aliments/poireau-dodo.webp') },
  betterave: { label: 'Betterave', tint: '#B8386F', match: only('betteraves?'),
    awake: require('../../assets/images/aliments/betterave.webp'), asleep: require('../../assets/images/aliments/betterave-dodo.webp') },
  'haricots-verts': { label: 'Haricots verts', tint: '#7DBB57', match: only('haricots? verts?'),
    awake: require('../../assets/images/aliments/haricots-verts.webp'), asleep: require('../../assets/images/aliments/haricots-verts-dodo.webp') },
  radis: { label: 'Radis', tint: '#EE5E8B', match: only('radis'),
    awake: require('../../assets/images/aliments/radis.webp'), asleep: require('../../assets/images/aliments/radis-dodo.webp') },
  quinoa: { label: 'Quinoa', tint: '#E9CF9C', match: only('quinoa'),
    awake: require('../../assets/images/aliments/quinoa.webp'), asleep: require('../../assets/images/aliments/quinoa-dodo.webp') },
  semoule: { label: 'Semoule', tint: '#F5D582', match: only('(semoule|couscous|boulgour)'),
    awake: require('../../assets/images/aliments/semoule.webp'), asleep: require('../../assets/images/aliments/semoule-dodo.webp') },
  pain: { label: 'Pain', tint: '#E3B071', match: only('(pains?|baguettes?|tortillas?|pitas?|chapelure)'),
    awake: require('../../assets/images/aliments/pain.webp'), asleep: require('../../assets/images/aliments/pain-dodo.webp') },
  avoine: { label: 'Avoine', tint: '#EBD6AC', match: only("(flocons d'avoine|avoine|granola|muesli)"),
    awake: require('../../assets/images/aliments/avoine.webp'), asleep: require('../../assets/images/aliments/avoine-dodo.webp') },
  gingembre: { label: 'Gingembre', tint: '#E2BB80', match: only('gingembre'),
    awake: require('../../assets/images/aliments/gingembre.webp'), asleep: require('../../assets/images/aliments/gingembre-dodo.webp') },
  orange: { label: 'Orange', tint: '#F89F45', match: only("((jus|zeste) d')?(oranges?|clementines?|mandarines?)"),
    awake: require('../../assets/images/aliments/orange.webp'), asleep: require('../../assets/images/aliments/orange-dodo.webp') },
  myrtille: { label: 'Myrtilles', tint: '#6C7FCB', match: only('(myrtilles?|mures?|cassis)'),
    awake: require('../../assets/images/aliments/myrtille.webp'), asleep: require('../../assets/images/aliments/myrtille-dodo.webp') },
  mangue: { label: 'Mangue', tint: '#F9A648', match: only('mangues?'),
    awake: require('../../assets/images/aliments/mangue.webp'), asleep: require('../../assets/images/aliments/mangue-dodo.webp') },
  poire: { label: 'Poire', tint: '#D9DA68', match: only('poires?'),
    awake: require('../../assets/images/aliments/poire.webp'), asleep: require('../../assets/images/aliments/poire-dodo.webp') },
  kiwi: { label: 'Kiwi', tint: '#A9D25E', match: only('kiwis?'),
    awake: require('../../assets/images/aliments/kiwi.webp'), asleep: require('../../assets/images/aliments/kiwi-dodo.webp') },
  ananas: { label: 'Ananas', tint: '#F9C64F', match: only('ananas'),
    awake: require('../../assets/images/aliments/ananas.webp'), asleep: require('../../assets/images/aliments/ananas-dodo.webp') },
  olives: { label: 'Olives', tint: '#A5B552', match: only('olives?'),
    awake: require('../../assets/images/aliments/olives.webp'), asleep: require('../../assets/images/aliments/olives-dodo.webp') },
  graines: { label: 'Graines', tint: '#D9BC84', match: only('(graines? de (sesame|courge|tournesol|chia|lin|pavot)|graines?|pignons?)'),
    awake: require('../../assets/images/aliments/graines.webp'), asleep: require('../../assets/images/aliments/graines-dodo.webp') },
  'lait-vegetal': { label: 'Lait végétal', tint: '#FBF6E8', match: only("((lait|yaourt|creme|boisson) (vegetale?|d'avoine|de soja|d'amande|de riz)|skyr vegetal)"),
    awake: require('../../assets/images/aliments/lait-vegetal.webp'), asleep: require('../../assets/images/aliments/lait-vegetal-dodo.webp') },
} satisfies Record<string, Food>;

export type FoodId = keyof typeof LIST;
export const FOODS: Record<FoodId, Food> = LIST;
/** Blancs, ils délaveraient le bouillon : ils ne comptent pas dans sa couleur, et leur traînée reste légère. */
export const PALE: FoodId[] = ['riz', 'ail', 'tofu', 'chou-fleur', 'coco', 'farine', 'lait-vegetal'];
/** Vers quoi tend tout mélange : un doré de sauce, jamais un marron terne. */
export const SAUCE = '#F6AE55';
export const FOOD_IDS = Object.keys(LIST) as FoodId[];

/** Largeur et hauteur de l'aliment dans son image carrée. */
export const sizeOf = (id: FoodId): readonly [number, number] => FOOD_SIZES[id];

/** Rayons du frigo : chaque aliment a une seule place, les plus courants d'abord. */
export const FAMILIES: { id: string; label: string; foods: FoodId[] }[] = [
  { id: 'legumes', label: 'Légumes', foods: ['tomate', 'carotte', 'oignon', 'ail', 'courgette', 'poivron', 'pomme-de-terre', 'champignon', 'aubergine', 'epinards', 'avocat', 'salade', 'concombre', 'chou-fleur', 'poireau', 'courge', 'patate-douce', 'haricots-verts', 'petits-pois', 'mais', 'chou-rouge', 'betterave', 'radis'] },
  { id: 'proteines', label: 'Protéines', foods: ['tofu', 'pois-chiches', 'lentilles', 'haricots', 'noix', 'graines'] },
  { id: 'feculents', label: 'Féculents', foods: ['pates', 'riz', 'nouilles', 'pain', 'semoule', 'quinoa', 'avoine', 'farine'] },
  { id: 'fruits', label: 'Fruits', foods: ['banane', 'pomme', 'fruits-rouges', 'citron', 'orange', 'poire', 'mangue', 'myrtille', 'kiwi', 'ananas'] },
  { id: 'saveurs', label: 'Saveurs', foods: ['herbes', 'gingembre', 'piment', 'olives', 'coco', 'lait-vegetal', 'chocolat'] },
];

const known = new Map<string, FoodId | null>();
/** L'aliment 3D d'un ingrédient (« 400 g de tomates pelées » : tomate), ou null. Attend le nom sans la quantité. */
export function foodOf(name: string): FoodId | null {
  const before = known.get(name);
  if (before !== undefined) return before;
  const text = normalize(name);
  const food = FOOD_IDS.find((id) => FOODS[id].match.test(text)) ?? null;
  known.set(name, food);
  return food;
}

/** `sharp` garde l'image entière en mémoire, pour un aliment que la caméra grossit. */
export function Food3D({ id, size, awake = true, sharp = false }: { id: FoodId; size: number; awake?: boolean; sharp?: boolean }) {
  return <Image source={awake ? FOODS[id].awake : FOODS[id].asleep} style={{ width: size, height: size }} contentFit="contain" transition={160} allowDownscaling={!sharp} accessible={false} />;
}
