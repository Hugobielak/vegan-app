import type { Ingredient } from '../../src/lib/quantities.ts';

/**
 * Prix des aliments en supermarché en France, relevés en 2026 : prix d'un produit courant, ni bio ni en promotion.
 * Fruits et légumes : FranceAgriMer (RNM, grandes surfaces), observatoire Familles Rurales, INSEE. Épicerie et frais : rayons de carrefour.fr.
 * `est` : pas de relevé trouvé, prix estimé d'après un produit proche. Sources et méthode : docs/prix.md.
 */
type Price = {
  match: RegExp;
  /** Prix au kilo ou au litre. */
  kilo: number;
  /** Poids d'une pièce, d'une boîte, d'un bouquet… en grammes. */
  piece?: number;
  /** Poids d'une cuillère à soupe, en grammes (15 par défaut). Une cuillère à café en fait le tiers. */
  spoon?: number;
  est?: true;
};

/** Le premier nom qui correspond gagne : du plus précis au plus général. */
const PRICES: Price[] = [
  // Assaisonnements et condiments
  { match: /^(fleur de )?sel\b/, kilo: 1 }, { match: /^poivre/, kilo: 60, spoon: 6 },
  { match: /ail en poudre/, kilo: 18, spoon: 9 }, { match: /paprika fume/, kilo: 60, spoon: 7 }, { match: /paprika/, kilo: 15, spoon: 7 }, { match: /curry/, kilo: 15, spoon: 7 },
  { match: /cumin/, kilo: 22, spoon: 7 }, { match: /curcuma/, kilo: 24, spoon: 8 }, { match: /cannelle/, kilo: 25, spoon: 8 }, { match: /muscade/, kilo: 45, spoon: 7 },
  { match: /garam masala|ras el hanout/, kilo: 45, spoon: 7, est: true }, { match: /piment (en flocons|doux)|^piment$/, kilo: 45, spoon: 6 }, { match: /origan|thym/, kilo: 110, spoon: 3 },
  { match: /laurier/, kilo: 60, piece: 0.5, est: true }, { match: /romarin/, kilo: 50, piece: 3, est: true },
  { match: /bouillon/, kilo: 0.4 }, { match: /sauce soja/, kilo: 10 }, { match: /vinaigre de riz/, kilo: 9, est: true }, { match: /vinaigre balsamique/, kilo: 7, est: true }, { match: /vinaigre/, kilo: 2.5, est: true }, { match: /vin blanc/, kilo: 5, est: true },
  { match: /moutarde/, kilo: 4.5, est: true }, { match: /miso/, kilo: 20, spoon: 18, est: true }, { match: /sauce (pimentee|tomate pimentee)|puree de piment/, kilo: 12, est: true }, { match: /barbecue/, kilo: 7, est: true },
  { match: /capres/, kilo: 18, spoon: 10, est: true }, { match: /cornichon/, kilo: 11, piece: 8 }, { match: /olives (vertes|noires)/, kilo: 12 }, { match: /wakame/, kilo: 110, spoon: 3, est: true }, { match: /nori/, kilo: 130, piece: 2.7, est: true },
  { match: /levure maltee/, kilo: 28, spoon: 5, est: true }, { match: /levure de boulanger/, kilo: 40, piece: 6, est: true }, { match: /levure chimique/, kilo: 12, piece: 11, spoon: 12, est: true },
  // Huiles et sucres
  { match: /huile d.olive/, kilo: 10.5, spoon: 13.5 }, { match: /huile de sesame/, kilo: 27, spoon: 13.5 }, { match: /huile de coco/, kilo: 14, spoon: 13.5, est: true }, { match: /huile/, kilo: 2.9, spoon: 13.5 },
  { match: /sirop d.erable/, kilo: 13.4, spoon: 20 }, { match: /sirop d.agave/, kilo: 7, spoon: 20 }, { match: /confiture/, kilo: 7, spoon: 20 }, { match: /sucre glace/, kilo: 3.3 }, { match: /sucre roux/, kilo: 3, est: true }, { match: /sucre/, kilo: 1.6, spoon: 13 },
  // Boîtes
  { match: /tomates (pelees|concassees)/, kilo: 2.6 }, { match: /concentre de tomate/, kilo: 6, est: true }, { match: /sauce tomate/, kilo: 5 }, { match: /tomates sechees/, kilo: 25, piece: 6 },
  { match: /farine de pois chiche/, kilo: 5, spoon: 8, est: true }, { match: /pois chiches|haricots (rouges|blancs)/, kilo: 2.5, piece: 400 }, { match: /mais\b/, kilo: 3.6 },
  // Féculents
  { match: /galettes? de riz/, kilo: 9, piece: 8, est: true }, { match: /nouilles de riz/, kilo: 8.2 }, { match: /vermicelles/, kilo: 7, est: true }, { match: /nouilles/, kilo: 5, est: true },
  { match: /riz cuit/, kilo: 0.8 }, { match: /riz basmati/, kilo: 3 }, { match: /riz arborio/, kilo: 3.2 }, { match: /riz a sushi/, kilo: 2.4 }, { match: /riz gluant/, kilo: 4, est: true }, { match: /^riz/, kilo: 1.9 },
  { match: /tagliatelles/, kilo: 3.2, est: true }, { match: /penne|spaghettis|fusillis|farfalles/, kilo: 2.3 }, { match: /semoule/, kilo: 2.6 }, { match: /boulgour/, kilo: 3.4 }, { match: /quinoa souffle/, kilo: 18, spoon: 3, est: true }, { match: /quinoa/, kilo: 7.5 },
  { match: /polenta/, kilo: 2.5 }, { match: /lentilles corail/, kilo: 3.6 }, { match: /lentilles/, kilo: 3.2 }, { match: /flocons/, kilo: 2.1 }, { match: /granola/, kilo: 7, est: true }, { match: /fecule|maizena/, kilo: 5, spoon: 8, est: true }, { match: /farine/, kilo: 1.2, spoon: 8 },
  { match: /baguette/, kilo: 5, piece: 15 }, { match: /pain de mie/, kilo: 4.3, piece: 30 }, { match: /pains a burger/, kilo: 6, piece: 65, est: true }, { match: /^pain/, kilo: 4.3, piece: 40 }, { match: /petites tortillas/, kilo: 6, piece: 30, est: true }, { match: /tortillas/, kilo: 6, piece: 60, est: true },
  { match: /pate a pizza/, kilo: 6.5, piece: 280, est: true }, { match: /chapelure/, kilo: 4, est: true }, { match: /chips/, kilo: 8 },
  // Protéines et crémerie végétales
  { match: /proteines de soja/, kilo: 12.3 }, { match: /tofu soyeux/, kilo: 7.1 }, { match: /tofu fume/, kilo: 14 }, { match: /tofu/, kilo: 11.5 }, { match: /tempeh/, kilo: 26 }, { match: /edamame/, kilo: 9, est: true },
  { match: /lait de coco/, kilo: 4.2 }, { match: /creme de coco/, kilo: 6 }, { match: /creme de soja/, kilo: 4.1 }, { match: /lait de soja/, kilo: 1.2 }, { match: /lait d.avoine/, kilo: 1.5 }, { match: /lait d.amande/, kilo: 1.8 },
  { match: /skyr/, kilo: 6, est: true }, { match: /yaourt/, kilo: 3.5, piece: 100 }, { match: /fromage frais vegetal/, kilo: 17 }, { match: /margarine/, kilo: 9 }, { match: /glace vanille/, kilo: 10, est: true }, { match: /houmous/, kilo: 10, est: true },
  // Graines et fruits secs
  { match: /puree d.amande/, kilo: 33 }, { match: /tahini/, kilo: 20 }, { match: /beurre de cacahuete/, kilo: 9.8 }, { match: /amandes effilees/, kilo: 20, spoon: 7, est: true }, { match: /amandes/, kilo: 16 }, { match: /noix de cajou/, kilo: 20 }, { match: /noix de coco/, kilo: 7, spoon: 6 }, { match: /noix de pecan/, kilo: 32, est: true }, { match: /^noix/, kilo: 21 }, { match: /noisettes/, kilo: 26 },
  { match: /pistaches/, kilo: 32, spoon: 10, est: true }, { match: /cacahuetes/, kilo: 9 }, { match: /graines de courge/, kilo: 22, spoon: 10 }, { match: /graines de sesame noir/, kilo: 16, spoon: 9, est: true }, { match: /graines de sesame/, kilo: 11, spoon: 9 }, { match: /graines de chia/, kilo: 18, spoon: 11 },
  { match: /graines de pavot/, kilo: 30, spoon: 9 }, { match: /graines de (tournesol|lin)/, kilo: 8, spoon: 9 }, { match: /raisins secs/, kilo: 6.6, spoon: 10 }, { match: /cranberries/, kilo: 14, est: true }, { match: /abricots secs/, kilo: 12, est: true }, { match: /dattes/, kilo: 9, est: true }, { match: /cacao/, kilo: 18, spoon: 7, est: true }, { match: /chocolat/, kilo: 14, est: true },
  // Herbes : un bouquet du rayon coûte 0,99 €
  { match: /coriandre|persil|basilic|menthe|aneth|ciboulette|herbes fraiches/, kilo: 33, piece: 30 }, { match: /gingembre/, kilo: 9, piece: 20, est: true }, { match: /citronnelle/, kilo: 20, piece: 20, est: true },
  // Légumes
  { match: /pommes? de terre nouvelles/, kilo: 2.5 }, { match: /petites pommes de terre/, kilo: 2.5, piece: 60 }, { match: /pommes? de terre/, kilo: 1.6, piece: 150 }, { match: /patates? douces?/, kilo: 3.6, piece: 300 },
  { match: /oignons? nouveaux?|petits oignons verts/, kilo: 10, piece: 25 }, { match: /oignons? rouges?/, kilo: 3.2, piece: 110, est: true }, { match: /oignons?/, kilo: 2.6, piece: 110 }, { match: /echalote/, kilo: 6, piece: 30, est: true }, { match: /^ail/, kilo: 12, piece: 6 },
  { match: /carottes?/, kilo: 1.95, piece: 110 }, { match: /tomates cerises/, kilo: 7.5 }, { match: /tomates?/, kilo: 3.4, piece: 125 }, { match: /petite courgette/, kilo: 2.7, piece: 130 }, { match: /courgettes?/, kilo: 2.7, piece: 200 }, { match: /aubergines?/, kilo: 3.1, piece: 320 },
  { match: /petits poivrons/, kilo: 5, piece: 80 }, { match: /poivrons?/, kilo: 5, piece: 190 }, { match: /concombre/, kilo: 3.4, piece: 390 }, { match: /chou-fleur/, kilo: 2.8, piece: 1000 }, { match: /brocoli/, kilo: 4.4, piece: 450 }, { match: /chou kale/, kilo: 7, est: true }, { match: /pak choi/, kilo: 6.7, piece: 150 }, { match: /chou (blanc|rouge)/, kilo: 2.2, piece: 1000 },
  { match: /shiitake/, kilo: 19 }, { match: /champignons/, kilo: 6.2 }, { match: /epinards/, kilo: 9, est: true }, { match: /blancs? de poireaux?/, kilo: 7.4, piece: 110 }, { match: /poireaux?/, kilo: 2.9, piece: 200 }, { match: /asperges/, kilo: 11, est: true }, { match: /petits artichauts/, kilo: 7, piece: 120, est: true }, { match: /artichauts?/, kilo: 4, piece: 350, est: true },
  { match: /fenouils?/, kilo: 3.8, piece: 300, est: true }, { match: /navets/, kilo: 2.6, piece: 120, est: true }, { match: /panais/, kilo: 3.5, piece: 150, est: true }, { match: /betteraves? cuites?/, kilo: 3.6, piece: 130, est: true }, { match: /betteraves/, kilo: 2.8, piece: 150, est: true }, { match: /celeri/, kilo: 3, piece: 60, est: true },
  { match: /haricots verts/, kilo: 7.2 }, { match: /petits pois/, kilo: 3.5, est: true }, { match: /potimarron|courge/, kilo: 2.6, est: true }, { match: /radis/, kilo: 7, piece: 12 }, { match: /laitue|salade/, kilo: 4.4, piece: 310 }, { match: /mache/, kilo: 13.8 }, { match: /roquette/, kilo: 14, est: true }, { match: /piments? (rouges?|seches)/, kilo: 15, piece: 15, est: true },
  // Fruits
  { match: /avocats?/, kilo: 8, piece: 175 }, { match: /bananes?/, kilo: 2.1, piece: 170 }, { match: /citrons? verts?/, kilo: 7.5, piece: 90 }, { match: /citrons?/, kilo: 3.9, piece: 130 }, { match: /oranges?/, kilo: 2.4, piece: 200 }, { match: /clementine/, kilo: 3.9, piece: 80 }, { match: /pommes?/, kilo: 2.6, piece: 180 }, { match: /poires?/, kilo: 3.5, piece: 200 },
  { match: /ananas/, kilo: 1.8, piece: 1270 }, { match: /mangues?/, kilo: 5, piece: 400 }, { match: /papaye/, kilo: 6, piece: 500, est: true }, { match: /kiwis?/, kilo: 7, piece: 100 }, { match: /grenade/, kilo: 6, piece: 330 }, { match: /figues/, kilo: 12, piece: 45 }, { match: /peches/, kilo: 3.9, piece: 150 }, { match: /raisin/, kilo: 3.3 },
  { match: /fraises surgelees/, kilo: 7, est: true }, { match: /fraises/, kilo: 10, piece: 18 }, { match: /framboises surgelees/, kilo: 11, est: true }, { match: /framboises/, kilo: 20, est: true }, { match: /myrtilles/, kilo: 18 },
];

const GRAMS: Record<string, number> = { kg: 1000, l: 1000, g: 1, ml: 1, cl: 10, dl: 100, mg: 0.001, verre: 200, tasse: 200 };
/** Petites mesures d'herbes, de salade ou d'épices, en grammes. */
const SMALL: Record<string, number> = { 'poignée': 25, 'pincée': 0.4, feuille: 0.4 };
const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const priceEntry = (name: string) => PRICES.find((p) => p.match.test(clean(name)));

/** Ce que coûte la quantité utilisée, pas le paquet entier. Sans quantité (« Coriandre ») : un quart de pièce. Null si l'aliment n’est pas dans la liste. */
export function costOf({ q, unit, name }: Ingredient): number | null {
  const p = priceEntry(name);
  if (!p) return null;
  const spoon = p.spoon ?? 15;
  const piece = p.piece ?? 0;
  if (q === null) return (piece * p.kilo) / 4000;
  // Le radis se vend à la botte, l'oignon nouveau aussi ; une feuille de nori ou de laurier est une pièce.
  const grams = unit === null ? piece : unit === 'c. à s.' ? spoon : unit === 'c. à c.' ? spoon / 3 : unit === 'botte' ? 200 : unit === 'feuille' && !/menthe/.test(clean(name)) ? piece : GRAMS[unit] ?? SMALL[unit] ?? piece;
  return (q * grams * p.kilo) / 1000;
}

/** Prix d'une portion, arrondi à 10 centimes. */
export const pricePerServing = (ingredients: Ingredient[], servings: number) =>
  Math.round((ingredients.reduce((sum, i) => sum + (costOf(i) ?? 0), 0) / servings) * 10) / 10;
