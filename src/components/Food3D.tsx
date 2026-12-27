import { Image, type ImageSource } from 'expo-image';
import { FOOD_SIZES } from './foodSizes';
import { normalize } from '@/lib/courses';

/**
 * Les aliments 3D, sans visage : seul Brocco a des yeux. Même cadre carré et même lumière que lui.
 * Pour changer un visuel, remplacer assets/images/aliments/nom.webp (fond transparent), puis relancer scripts/3d/post_aliments.py pour ses mesures.
 * `tint` est la couleur que l'aliment donne à la marmite.
 */
type Food = { label: string; tint: string; image: ImageSource; match: RegExp };
const only = (words: string) => new RegExp(`^(?:petite?s? |grosse?s? |jeunes? )?(?:${words})(?![a-z])`);

const LIST = {
  tomate: { label: 'Tomate', tint: '#E8604A', match: only('(tomates?|puree de tomate|coulis de tomate|pulpe de tomate)'), image: require('../../assets/images/aliments/tomate.webp') },
  carotte: { label: 'Carotte', tint: '#F2934A', match: only('carottes?'), image: require('../../assets/images/aliments/carotte.webp') },
  oignon: { label: 'Oignon', tint: '#E2A860', match: only('(oignons?(?! (verts?|nouveaux?))|echalotes?)'), image: require('../../assets/images/aliments/oignon.webp') },
  ail: { label: 'Ail', tint: '#F3E6D8', match: only('(ail|aulx)'), image: require('../../assets/images/aliments/ail.webp') },
  avocat: { label: 'Avocat', tint: '#A9C96A', match: only('avocats?'), image: require('../../assets/images/aliments/avocat.webp') },
  'pois-chiches': { label: 'Pois chiches', tint: '#EBC98C', match: only('pois chiches?'), image: require('../../assets/images/aliments/pois-chiches.webp') },
  champignon: { label: 'Champignon', tint: '#CFA57C', match: only('(champignons?|shiitakes?|pleurotes?)'), image: require('../../assets/images/aliments/champignon.webp') },
  'chou-fleur': { label: 'Chou-fleur', tint: '#F4EBD2', match: only('choux?-fleurs?'), image: require('../../assets/images/aliments/chou-fleur.webp') },
  aubergine: { label: 'Aubergine', tint: '#8A62B8', match: only('aubergines?'), image: require('../../assets/images/aliments/aubergine.webp') },
  courge: { label: 'Courge', tint: '#EFA85C', match: only('(courges?|potimarrons?|potirons?|butternuts?|citrouilles?)'), image: require('../../assets/images/aliments/courge.webp') },
  'patate-douce': { label: 'Patate douce', tint: '#E07A56', match: only('patates? douces?'), image: require('../../assets/images/aliments/patate-douce.webp') },
  poivron: { label: 'Poivron', tint: '#F4B63C', match: only('poivrons?'), image: require('../../assets/images/aliments/poivron.webp') },
  epinards: { label: 'Épinards', tint: '#5FA651', match: only('epinards?'), image: require('../../assets/images/aliments/epinards.webp') },
  tofu: { label: 'Tofu', tint: '#F8EFD9', match: only('tofu'), image: require('../../assets/images/aliments/tofu.webp') },
  pates: { label: 'Pâtes', tint: '#F3CC74', match: only('(pates?(?! (a|de|d))|penne|farfalles?|spaghettis?|fusillis?|coquillettes?|macaronis?|tagliatelles?|linguines?|rigatonis?)'), image: require('../../assets/images/aliments/pates.webp') },
  riz: { label: 'Riz', tint: '#FBF6EA', match: only('riz'), image: require('../../assets/images/aliments/riz.webp') },
  nouilles: { label: 'Nouilles', tint: '#F2D48A', match: only('(nouilles?|ramens?|udons?|sobas?|vermicelles?)'), image: require('../../assets/images/aliments/nouilles.webp') },
  lentilles: { label: 'Lentilles', tint: '#EE8A55', match: only('lentilles?'), image: require('../../assets/images/aliments/lentilles.webp') },
  coco: { label: 'Lait de coco', tint: '#FFFDF6', match: only('(lait|creme) de coco'), image: require('../../assets/images/aliments/coco.webp') },
  citron: { label: 'Citron', tint: '#F8DC5A', match: only('((jus|zeste) de )?citrons?(?! verts?)'), image: require('../../assets/images/aliments/citron.webp') },
  banane: { label: 'Banane', tint: '#F8DE7A', match: only('bananes?'), image: require('../../assets/images/aliments/banane.webp') },
  chocolat: { label: 'Chocolat', tint: '#7A4B33', match: only('chocolat'), image: require('../../assets/images/aliments/chocolat.webp') },
  concombre: { label: 'Concombre', tint: '#7DB56A', match: only('concombres?'), image: require('../../assets/images/aliments/concombre.webp') },
  pomme: { label: 'Pomme', tint: '#BBD66A', match: only('pommes?(?! de terre)'), image: require('../../assets/images/aliments/pomme.webp') },
  herbes: { label: 'Herbes', tint: '#6DB552', match: only('(coriandre|persil|ciboulette|aneth|herbes? fraiches?)'), image: require('../../assets/images/aliments/herbes.webp') },
  salade: { label: 'Salade', tint: '#A5D56C', match: only('(salades?|laitues?|roquette|mache|mesclun|chou kale|kale)'), image: require('../../assets/images/aliments/salade.webp') },
  courgette: { label: 'Courgette', tint: '#8CC467', match: only('(courgettes?)'), image: require('../../assets/images/aliments/courgette.webp') },
  'pomme-de-terre': { label: 'Pomme de terre', tint: '#E3BE86', match: only('(pommes? de terre)'), image: require('../../assets/images/aliments/pomme-de-terre.webp') },
  'petits-pois': { label: 'Petits pois', tint: '#8FCB5B', match: only('(petits pois)'), image: require('../../assets/images/aliments/petits-pois.webp') },
  mais: { label: 'Maïs', tint: '#FBCF4A', match: only('(mais)'), image: require('../../assets/images/aliments/mais.webp') },
  haricots: { label: 'Haricots rouges', tint: '#BC5148', match: only('(haricots? (rouges?|noirs?))'), image: require('../../assets/images/aliments/haricots.webp') },
  'chou-rouge': { label: 'Chou rouge', tint: '#9A5BAB', match: only('(choux? rouges?)'), image: require('../../assets/images/aliments/chou-rouge.webp') },
  piment: { label: 'Piment', tint: '#E9493F', match: only('(piments?(?! doux))'), image: require('../../assets/images/aliments/piment.webp') },
  noix: { label: 'Noix', tint: '#C08A55', match: only("(noix(?! de (coco|muscade))|noisettes?|cajou)"), image: require('../../assets/images/aliments/noix.webp') },
  farine: { label: 'Farine', tint: '#FBF3E2', match: only('(farine)'), image: require('../../assets/images/aliments/farine.webp') },
  'fruits-rouges': { label: 'Fruits rouges', tint: '#F0596A', match: only('(fraises?|groseilles?|fruits rouges)'), image: require('../../assets/images/aliments/fruits-rouges.webp') },
  poireau: { label: 'Poireau', tint: '#B5D98A', match: only('poireaux?'), image: require('../../assets/images/aliments/poireau.webp') },
  betterave: { label: 'Betterave', tint: '#B8386F', match: only('betteraves?'), image: require('../../assets/images/aliments/betterave.webp') },
  'haricots-verts': { label: 'Haricots verts', tint: '#7DBB57', match: only('haricots? verts?'), image: require('../../assets/images/aliments/haricots-verts.webp') },
  radis: { label: 'Radis', tint: '#EE5E8B', match: only('radis'), image: require('../../assets/images/aliments/radis.webp') },
  quinoa: { label: 'Quinoa', tint: '#E9CF9C', match: only('quinoa'), image: require('../../assets/images/aliments/quinoa.webp') },
  semoule: { label: 'Semoule', tint: '#F5D582', match: only('(semoule|couscous|boulgour)'), image: require('../../assets/images/aliments/semoule.webp') },
  pain: { label: 'Pain', tint: '#E3B071', match: only('(pains?|baguettes?|pitas?|chapelure)'), image: require('../../assets/images/aliments/pain.webp') },
  avoine: { label: 'Avoine', tint: '#EBD6AC', match: only("(flocons d'avoine|avoine|granola|muesli)"), image: require('../../assets/images/aliments/avoine.webp') },
  gingembre: { label: 'Gingembre', tint: '#E2BB80', match: only('gingembre'), image: require('../../assets/images/aliments/gingembre.webp') },
  orange: { label: 'Orange', tint: '#F89F45', match: only("((jus|zeste) d')?(oranges?|clementines?|mandarines?)"), image: require('../../assets/images/aliments/orange.webp') },
  myrtille: { label: 'Myrtilles', tint: '#6C7FCB', match: only('(myrtilles?|mures?|cassis)'), image: require('../../assets/images/aliments/myrtille.webp') },
  mangue: { label: 'Mangue', tint: '#F9A648', match: only('mangues?'), image: require('../../assets/images/aliments/mangue.webp') },
  poire: { label: 'Poire', tint: '#D9DA68', match: only('poires?'), image: require('../../assets/images/aliments/poire.webp') },
  kiwi: { label: 'Kiwi', tint: '#A9D25E', match: only('kiwis?'), image: require('../../assets/images/aliments/kiwi.webp') },
  ananas: { label: 'Ananas', tint: '#F9C64F', match: only('ananas'), image: require('../../assets/images/aliments/ananas.webp') },
  olives: { label: 'Olives', tint: '#A5B552', match: only('olives?'), image: require('../../assets/images/aliments/olives.webp') },
  graines: { label: 'Graines', tint: '#D9BC84', match: only('(graines? de (sesame|courge|tournesol|chia|lin|pavot)|graines?|pignons?)'), image: require('../../assets/images/aliments/graines.webp') },
  'lait-vegetal': { label: 'Lait végétal', tint: '#FBF6E8', match: only("((lait|boisson) (vegetale?|d'avoine|de soja|d'amandes?|de riz))"), image: require('../../assets/images/aliments/lait-vegetal.webp') },
  brocoli: { label: 'Brocoli', tint: '#7DBB57', match: only('(brocolis?)'), image: require('../../assets/images/aliments/brocoli.webp') },
  celeri: { label: 'Céleri', tint: '#BEDD8C', match: only('celeris?'), image: require('../../assets/images/aliments/celeri.webp') },
  'chou-vert': { label: 'Chou', tint: '#BFDD8C', match: only('(choux? (blancs?|verts?|chinois|frises?|pointus?)|pak choi)'), image: require('../../assets/images/aliments/chou-vert.webp') },
  'oignon-vert': { label: 'Oignon vert', tint: '#A9D07C', match: only('(oignons? (verts?|nouveaux?)|cebettes?)'), image: require('../../assets/images/aliments/oignon-vert.webp') },
  framboise: { label: 'Framboise', tint: '#E95578', match: only('framboises?'), image: require('../../assets/images/aliments/framboise.webp') },
  'citron-vert': { label: 'Citron vert', tint: '#BBDD62', match: only('((jus|zeste) de )?citrons? verts?'), image: require('../../assets/images/aliments/citron-vert.webp') },
  amande: { label: 'Amande', tint: '#DDB17C', match: only("(amandes?|puree d'amandes?|poudre d'amandes?)"), image: require('../../assets/images/aliments/amande.webp') },
  cacahuete: { label: 'Cacahuète', tint: '#D9A562', match: only('(cacahuetes?|beurre de cacahuetes?)'), image: require('../../assets/images/aliments/cacahuete.webp') },
  pistache: { label: 'Pistache', tint: '#B5C76A', match: only('pistaches?'), image: require('../../assets/images/aliments/pistache.webp') },
  tortilla: { label: 'Tortillas', tint: '#F0D49A', match: only('(tortillas?|wraps?)'), image: require('../../assets/images/aliments/tortilla.webp') },
  basilic: { label: 'Basilic', tint: '#6DB95C', match: only('basilic'), image: require('../../assets/images/aliments/basilic.webp') },
  menthe: { label: 'Menthe', tint: '#6FC48E', match: only('menthe'), image: require('../../assets/images/aliments/menthe.webp') },
  tahini: { label: 'Tahini', tint: '#EBCB95', match: only('(tahini|puree de sesame)'), image: require('../../assets/images/aliments/tahini.webp') },
  'sirop-erable': { label: 'Sirop d’érable', tint: '#CF7F35', match: only("sirop (d'erable|d'agave)"), image: require('../../assets/images/aliments/sirop-erable.webp') },
  'coco-rapee': { label: 'Coco râpée', tint: '#FFFBF0', match: only('(noix de coco|coco rapee)'), image: require('../../assets/images/aliments/coco-rapee.webp') },
  yaourt: { label: 'Yaourt végétal', tint: '#F6F1E4', match: only('(yaourts?|skyr)'), image: require('../../assets/images/aliments/yaourt.webp') },
  creme: { label: 'Crème végétale', tint: '#FFF6E4', match: only("creme (vegetale|de soja|d'avoine|de riz|liquide|fraiche)"), image: require('../../assets/images/aliments/creme.webp') },
  asperge: { label: 'Asperge', tint: '#A5CC6B', match: only('asperges?'), image: require('../../assets/images/aliments/asperge.webp') },
  fenouil: { label: 'Fenouil', tint: '#D7EBAF', match: only('fenouils?'), image: require('../../assets/images/aliments/fenouil.webp') },
  artichaut: { label: 'Artichaut', tint: '#A3BF80', match: only("((coeurs?|fonds?) d')?artichauts?"), image: require('../../assets/images/aliments/artichaut.webp') },
  peche: { label: 'Pêche', tint: '#F99A66', match: only('(peches?|nectarines?|brugnons?)'), image: require('../../assets/images/aliments/peche.webp') },
  raisin: { label: 'Raisin', tint: '#9A6BC0', match: only('raisins?(?! secs?)'), image: require('../../assets/images/aliments/raisin.webp') },
  figue: { label: 'Figue', tint: '#A0608E', match: only('figues?(?! seches?)'), image: require('../../assets/images/aliments/figue.webp') },
  grenade: { label: 'Grenade', tint: '#E04458', match: only('grenades?'), image: require('../../assets/images/aliments/grenade.webp') },
  tempeh: { label: 'Tempeh', tint: '#E5C48C', match: only('tempeh'), image: require('../../assets/images/aliments/tempeh.webp') },
  'haricots-blancs': { label: 'Haricots blancs', tint: '#F6E9CB', match: only('haricots? blancs?'), image: require('../../assets/images/aliments/haricots-blancs.webp') },
} satisfies Record<string, Food>;

export type FoodId = keyof typeof LIST;
export const FOODS: Record<FoodId, Food> = LIST;
/** Blancs, ils délaveraient le bouillon : ils ne comptent pas dans sa couleur, et leur traînée reste légère. */
export const PALE: FoodId[] = ['riz', 'ail', 'tofu', 'chou-fleur', 'coco', 'farine', 'lait-vegetal', 'creme', 'yaourt', 'coco-rapee'];
/** Vers quoi tend tout mélange : un doré de sauce, jamais un marron terne. */
export const SAUCE = '#F6AE55';
export const FOOD_IDS = Object.keys(LIST) as FoodId[];

/** Largeur et hauteur de l'aliment dans son image carrée. */
export const sizeOf = (id: FoodId): readonly [number, number] => FOOD_SIZES[id];

/** Rayons du frigo : chaque aliment a une seule place, les plus courants d'abord. */
export const FAMILIES: { id: string; label: string; foods: FoodId[] }[] = [
  { id: 'legumes', label: 'Légumes', foods: ['tomate', 'carotte', 'oignon', 'ail', 'courgette', 'poivron', 'pomme-de-terre', 'champignon', 'aubergine', 'epinards', 'brocoli', 'avocat', 'salade', 'concombre', 'chou-fleur', 'poireau', 'courge', 'patate-douce', 'haricots-verts', 'petits-pois', 'mais', 'chou-vert', 'chou-rouge', 'celeri', 'oignon-vert', 'betterave', 'radis', 'fenouil', 'asperge', 'artichaut'] },
  { id: 'proteines', label: 'Protéines', foods: ['tofu', 'pois-chiches', 'lentilles', 'haricots', 'haricots-blancs', 'tempeh', 'noix', 'amande', 'cacahuete', 'pistache', 'graines', 'tahini'] },
  { id: 'feculents', label: 'Féculents', foods: ['pates', 'riz', 'nouilles', 'pain', 'semoule', 'quinoa', 'avoine', 'tortilla', 'farine'] },
  { id: 'fruits', label: 'Fruits', foods: ['banane', 'pomme', 'fruits-rouges', 'citron', 'citron-vert', 'orange', 'framboise', 'myrtille', 'poire', 'peche', 'raisin', 'mangue', 'ananas', 'kiwi', 'figue', 'grenade'] },
  { id: 'saveurs', label: 'Saveurs', foods: ['herbes', 'basilic', 'menthe', 'gingembre', 'piment', 'olives', 'coco', 'coco-rapee', 'lait-vegetal', 'creme', 'yaourt', 'chocolat', 'sirop-erable'] },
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
export function Food3D({ id, size, sharp = false }: { id: FoodId; size: number; sharp?: boolean }) {
  return <Image source={FOODS[id].image} style={{ width: size, height: size }} contentFit="contain" allowDownscaling={!sharp} accessible={false} />;
}
