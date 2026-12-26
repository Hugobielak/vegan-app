/**
 * Règles du verdict vegan, à partir de l'analyse d'Open Food Facts.
 *
 * Principe : la justesse passe avant la simplicité. On répond clairement quand rien d'animal n'est en jeu, et on garde
 * « à vérifier » pour un vrai doute, en nommant l'ingrédient. Sources et mesures : docs/verdict.md.
 */
import { PLANT_WORDS } from '@/data/plantWords';
import type { ScanVerdict } from './database.types';
import type { OffIngredient, OffProduct } from './openFoodFacts';

/** `note` : pas un frein, mais l'origine exacte n'est pas écrite sur l'emballage (arômes). */
export type IngredientStatus = 'ok' | 'note' | 'doute' | 'vegetarien' | 'non';
export type AnalyzedIngredient = { name: string; status: IngredientStatus };
export type VeganAnalysis = {
  verdict: ScanVerdict;
  /** Un des doutes vient de la base elle-même, pas d'un mot que l'app ne connaît pas. */
  knownDoubt: boolean;
  /** Vrai si la fiche n'a pas de liste d'ingrédients. */
  uncertain: boolean;
  /** Une partie de la liste ne se lit pas (autre alphabet, photo floue) : elle peut cacher quelque chose. */
  unreadable: boolean;
  /** Le produit porte un label vegan (V-Label, Vegan Society…). */
  certified: boolean;
  ingredients: AnalyzedIngredient[];
  culprits: AnalyzedIngredient[];
  /** Ce qui reste à vérifier, nommé précisément (« E471 » plutôt que « émulsifiants »). */
  doubts: AnalyzedIngredient[];
  /** Petite précision sous un verdict vegan. */
  note: 'aromes' | 'sucre' | null;
};

/** Minuscules, sans accents ni ligatures, pour comparer les mots de l'emballage. */
export const plain = (t = '') => t.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_*’'-]/g, ' ').replace(/\s+/g, ' ').trim();

// Open Food Facts les classe « peut-être vegan ». En Europe, ils ne sont pas d'origine animale, ou l'allergène serait écrit
// (la lécithine d'œuf doit être signalée comme œuf, le lait du chocolat noir comme lait).
const CLEAR = /^en:(.*-)?(sugar|sugars|sugar-cube|sugar-syrup|molasses|syrup|caramel|sourdough|alcohol|durum-wheat-semolina-pasta|dark-chocolate|dark-chocolate-chunks|chocolate-powder|tomato-concentrate)$|^en:(e322i*|e170i*|e101i*|e375|e960[a-d]?|e150[a-d]?|spirulina-concentrate|(apple|orange|lemon|lime|citrus|grapefruit|fruit|plant|vegetable|tea|malt)-extract|vegetable-oil|vegetable-fat|oil|e160ai*)$|^fr:sucre-/;
const FLAVOUR = /flavou?r|^fr:aromes?\b/;

// Filet de sécurité : ces mots l'emportent quand Open Food Facts n'a pas reconnu l'ingrédient.
const NUTS = 'coco|noix de coco|amandes?|soja|avoine|riz|cajou|noisettes?|cacahuetes?|arachides?|sesame|epeautre|chanvre|tournesol|pistaches?|quinoa';
/** Laits, crèmes et beurres végétaux. « Yaourt au cacao » ou « fromage au sésame » n'en sont pas : ce sont des parfums. */
export const PLANT_MILK = new RegExp(
  [
    `\\b(laits?|boissons?|cremes?) (de |d )?(${NUTS})\\b`,
    `\\b(beurres?|puree|cremes?) (de |d )(${NUTS}|cacao|karite|mangue|illipe|kokum)\\b`,
    '\\bcremes? de (tartre|marrons?|chataignes?|cassis|menthe|mures?|framboises?|peches?|cacao|riz|balsamique)\\b',
    '\\b(laits?|boissons?|cremes?|beurres?|yaourts?|desserts?|fromages?|steaks?|saucisses?|specialites?|viandes?) (au soja|de soja|soja|vegetale?s?|vegetaux|vegane?s?)\\b',
    '\\b(coconut|almond|soya?|oat|rice|cashew|hazelnut|peanut|nut|cocoa|shea|plant|plant based|vegan|vegetable) (milk|cream|butter|drink|yogh?urt|cheese|meat)\\b',
    '\\bcacao maigre\\b',
    '\\bcream of (tartar|coconut)\\b',
    '\\b(leche|latte|crema|manteca|burro|mantequilla) (de|di) (coco|cocco|cacao|almendras|mandorle|soja|soia)\\b',
  ].join('|'),
  'g',
);
/** Produits laitiers, œufs, produits de la ruche. */
const DAIRY = /\b(laits?|lactes?|lactoserum|lactose|beurres?|babeurre|cremes?|fromages?|fromagere?s?|yaourts?|caseines?|caseinates?|oeufs?|ovalbumine|ovoproduits?|albumen|miel|abeilles?|propolis|gelee royale|emmental|parmesan|parmigiano|pecorino|mozzarella|cheddar|gruyere|mascarpone|ricotta|roquefort|camembert|reblochon|feta|brie|chevre|brebis|kefir|skyr|ghee|petit suisse|whey|milk|butter|buttermilk|cream|cheese|yogh?urts?|eggs?|honey|beeswax|casein|caseinate|milch|molke|sahne|kase|kaese|ei|eier|eigelb|honig|leche|queso|mantequilla|nata|huevos?|miele|latte|burro|formaggio|uov[ao]|melk|kaas|boter|eieren)\b/;
/** Viandes, poissons, fruits de mer, insectes et ce qu'on en tire. */
const MEAT = /\b(viandes?|animale?s?|animaux|os|sang|boeuf|veau|porc|porcine?s?|bovine?s?|jambon|lard|lardons?|bacon|saindoux|suif|couenne|boyaux?|poulet|poule|volailles?|dinde|dindonneau|canard|oie|pintade|chapon|cailles|lapin|agneau|mouton|gibier|sanglier|cerf|chevreuil|cheval|foies?|rognons?|tripes|saucisses?|saucissons?|chorizo|merguez|andouilles?|andouillettes?|boudins?|rillettes|mortadelle|salami|pancetta|prosciutto|coppa|gelatine|presure|collagene|keratine|elastine|lanoline|squalene|castoreum|gomme laque|shellac|poissons?|saumon|thon|anchois|cabillaud|morue|colin|merlu|merlan|lieu (noir|jaune)|sardines?|maquereaux?|harengs?|truites?|dorade|daurade|raie|sole|limande|anguilles?|surimi|caviar|tarama|fumet|nuoc mam|calamars?|calmars?|encornets?|seiches?|poulpes?|moules|huitres?|palourdes?|bulots?|bigorneaux|saint jacques|petoncles?|ormeaux?|fruits de mer|crevettes?|gambas|langoustes?|langoustines?|homards?|crabes?|ecrevisses?|krill|crustaces?|mollusques?|oursins?|escargots?|grenouilles?|insectes?|grillons?|criquets?|tenebrions?|acheta|vers de farine|cochenille|carmins?|gelatin|isinglass|rennet|beef|pork|veal|lamb|ham|turkey|duck|chicken|meat|liver|lard|tallow|bone|fish|tuna|salmon|cod|anchov(y|ies)|shrimps?|prawns?|crab|lobsters?|mussels?|oysters?|clams?|squid|octopus|crickets?|cochineal|carmine|schwein|schweinefleisch|rindfleisch|huhn|fisch|carne|cerdo|pollo|jamon|pescado|atun|gelatina|vlees|vis|kip)\b/;
/** Morceaux de phrase de l'emballage pris pour des ingrédients. */
const NOISE = /trace|contient |contiennent |^pour( \d|$)|peut contenir|peuvent|contenir|allergen|agriculture|biologique|equitable|raffine|origine|minimum|valeurs|nutrition|energie|conserver|en gras|attention|enfants|informations?|issus?\b|originaire|exprimes? en|^des et|francais|cultives?|convient|^\d|^.{0,2}$/;
/** Végétal, minéral ou simple nom de fonction (« acidifiant : … »), écrit d'une façon qu'Open Food Facts ne connaît pas. */
const HARMLESS = /\b(farines?|ble|epeautre|avoine|avoune|seigle|orge|mais|riz|quinoa|sarrasin|petales?|flocons?|son|sucres?|sirop|coco|cocos|cacao|chocolat noir|canne|betteraves?|fruits?|pommes?|figues?|raisins?|abricots?|dattes?|orange|citron|fraises?|framboises?|carottes?|tomates?|oignons?|pommes? de terre|legumes?|plantes?|menthe|mentha|menthol|eucalyptus|melisse|huiles?|lin|colza|tournesol|cire de carna?uba|gomme|amidon|fecule|pectines?|sel|eau|eaux|epices?|poivre|curcuma|vanille|spiruline|charbon vegetal|carotenes?|tocopherols?|levures?|soja|pois|lentilles?|haricots?|noix|amandes?|amandons?|noisettes?|cacahuetes?|sesame|graines?|acidifiants?|acidity regulator|correcteurs? d acidite|anti ?ox[iy]d[ai]nts?|antioxidant|colou?r|colorants?|emulsifiants?|epaississants?|gelifiants?|stabilisants?|conservateurs?|sweetener|edulcorants?|glazing agent|agents? d enrobage|(agents? )?anti ?agglomerants?|anti caking agent|raising agent|poudres? a lever|minerals?|mineraux|carotene|vitamine c|gruau|malt|agave|glycosides de steviol|bicarbonates?|chlorures?|nitrates?|sulfates?|calcium|magnesium|sodium|potassium|jus|juice|tomatoes|vegetable|acid malate|acides? (citrique|phosphorique|malique|tartrique|ascorbique|carbonique)|vert|moutarde|cafeine|saccharose|sulfite|algues?|flax|(extraits?|jus|pulpe) d agrumes)\b/;

/** « Vitamines (B6, D, E) » : Open Food Facts perd parfois la D en route. Elle vient souvent de la lanoline (graisse de laine). */
const VITAMIN_D = /vitamines?[^.]{0,90}\bD3?\b(?!['’])/i;

/** Un arôme qui évoque un produit animal reste un vrai doute. */
const ANIMAL_TASTE = /\b(beurre|butter|fromage|cheese|cheddar|miel|honey|bacon|lard|jambon|ham|poulet|chicken|volaille|boeuf|beef|viande|meat|barbecue|merguez|chorizo|crevettes?|shrimp|poisson|fish|creme|cream|bolognaise|raclette|fume|smoke)\b/;

const RANK: Record<IngredientStatus, number> = { ok: 0, note: 1, doute: 2, vegetarien: 3, non: 4 };
const worse = (a: IngredientStatus, b: IngredientStatus) => (RANK[b] > RANK[a] ? b : a);

/** Mentions de traces ou de public : elles ne font pas partie de la recette. */
const NOTICE = /\b(traces?|peuvent contenir|peut contenir|may contain|suitable for|convient aux?)\b/;
const isNotice = (i: OffIngredient) => i.vegan !== 'no' && plain(i.text).search(NOTICE) === 0;

/** Additifs écrits par leur seul code. Les autres sont végétaux, minéraux ou de synthèse. */
const CODE = /^e ?(\d{3,4})[a-z]{0,4}$/;
const ANIMAL_CODES = [120, 428, 441, 542, 904];
const HIVE_CODES = [901, 1105];
const UNSURE_CODES = [304, 422, 430, 431, 432, 433, 434, 435, 436, 442, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 481, 482, 483, 484, 491, 492, 493, 494, 495, 570, 572, 585, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 640, 910, 913, 920, 921, 966];
const codeStatus = (n: number): IngredientStatus => (ANIMAL_CODES.includes(n) ? 'non' : HIVE_CODES.includes(n) ? 'vegetarien' : UNSURE_CODES.includes(n) ? 'doute' : 'ok');

/** Tous les mots sont-ils connus pour être végétaux, minéraux ou neutres ? « Jus de moules » ne passe pas grâce à « jus ». */
function allKnown(text: string) {
  // Un autre alphabet ne se lit pas : on ne peut rien promettre.
  if (/[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.test(text)) return false;
  return (text.match(/[a-z]{2,}/g) ?? []).every((w) => PLANT_WORDS.has(w) || HARMLESS.test(w));
}

function statusOf(i: OffIngredient, animalTaste: boolean): IngredientStatus {
  if (i.vegan === 'no') return i.vegetarian === 'yes' ? 'vegetarien' : 'non';
  const id = i.id ?? '';
  const text = plain(i.text);
  const nested = !!i.ingredients?.length;
  if (id === 'en:cholecalciferol' || id === 'en:vitamin-d' || /^vitamines? d3?$/.test(text)) return 'doute';
  if (i.vegan === 'yes' || /^en:e960[a-d]?$/.test(id)) return 'ok';
  if (FLAVOUR.test(id) || /^aromes?\b/.test(text)) return animalTaste || ANIMAL_TASTE.test(plain(id)) || ANIMAL_TASTE.test(text) ? 'doute' : 'note';
  if (i.vegan === 'maybe') return CLEAR.test(id) || /\b(origine )?vegetale?s?\b/.test(text) || nested ? 'ok' : 'doute';
  // Ingrédient non reconnu : on lit les mots.
  const code = CODE.exec(text);
  if (code) return codeStatus(Number(code[1]));
  // Les ferments sont des bactéries, même ceux « de yaourt ».
  if (/^(ferments?|cultures?) (de |du )?(yaourts?|lactiques?)$/.test(text)) return 'ok';
  const notice = text.search(NOTICE);
  if (notice >= 0) {
    // Ce qui suit « peut contenir » ne compte pas ; ce qui précède, si.
    const before = text.slice(0, notice).replace(PLANT_MILK, ' ');
    return MEAT.test(before) ? 'non' : DAIRY.test(before) ? 'vegetarien' : 'ok';
  }
  if (/acides? gras|fatty acid|glycerides?|stearate/.test(text)) return 'doute';
  const rest = text.replace(PLANT_MILK, ' ').replace(/\b(sans|aucune?)( [a-z]+){0,3} d origine animale/g, ' ').replace(/\bsans [a-z]+/g, ' ');
  if (/\b(saveur|gout)\b/.test(rest) && (MEAT.test(rest) || DAIRY.test(rest))) return 'doute';
  if (MEAT.test(rest)) return 'non';
  if (DAIRY.test(rest)) return 'vegetarien';
  return nested || NOISE.test(text) || allKnown(rest) ? 'ok' : 'doute';
}

// Un produit à un seul ingrédient n'a pas toujours de liste. Ces familles-là ne laissent pas de place au doute.
const SINGLE = ['en:white-sugars', 'en:caster-sugars', 'en:cane-sugars', 'en:beet-sugars', 'en:lump-sugar', 'en:mineral-waters', 'en:spring-waters', 'en:salts', 'en:rices', 'en:olive-oils', 'en:sunflower-oils', 'en:wheat-flours', 'en:fresh-fruits', 'en:fresh-vegetables', 'en:dried-lentils'];
const SUGARS = ['en:white-sugars', 'en:caster-sugars', 'en:cane-sugars', 'en:beet-sugars', 'en:lump-sugar', 'en:brown-sugars'];
const ANIMAL_ALLERGENS = ['en:milk', 'en:eggs', 'en:fish', 'en:crustaceans', 'en:molluscs'];

/** Rayons où tout est d'origine animale : des œufs ou du beurre n'ont souvent pas de liste d'ingrédients. */
const ANIMAL_AISLES: [RegExp, string, IngredientStatus][] = [
  [/^en:(eggs|chicken-eggs|fresh-eggs|duck-eggs|quail-eggs|.*-chicken-eggs|.*-eggs)$/, 'Œufs', 'vegetarien'],
  [/^en:(honeys|flower-honeys|.*-honeys)$/, 'Miel', 'vegetarien'],
  [/^en:(butters|cow-milks|milks|goat-milks|sheep-milks|homogenized-milks|fermented-milk-products|animal-milks|(whole|skimmed|semi-skimmed)-milks)$/, 'Lait', 'vegetarien'],
  [/^en:(cheeses|cow-cheeses|goat-cheeses|sheep-s-milk-cheeses)$/, 'Lait', 'vegetarien'],
  [/^en:(meats|beef|pork|poultries|chickens|hams|sausages|beef-meat|pork-meat)$/, 'Viande', 'non'],
  [/^en:(fishes|salmons|tunas|seafood|shellfish|crustaceans|molluscs|shrimps|oysters|mussels)$/, 'Poisson ou fruits de mer', 'non'],
];
const PLANT_AISLES = /plant-based-(milk|egg|meat|cheese|butter|cream|yogurt|fish|alternative)|plant-milks|milk-substitutes|egg-substitutes|meat-(analogues|alternatives)|dairy-substitutes|substitutes|vegan|chocolate/;
/** Un titre qui commence ainsi ne laisse pas de doute, même sans rayon : « 6 œufs plein air », « Miel de lavande ». */
const TITLES: [RegExp, string, IngredientStatus][] = [
  // Même au milieu du titre : des pâtes aux œufs ne sont pas vegan non plus.
  [/^(?!.*\b(sans|free|chocolat|chocolate|paques|easter|surprise|praline|substitut|substitute|replacer|remplace)\b).*\b(oeufs?|eggs?)\b/, 'Œufs', 'vegetarien'],
  [/^miels?\b/, 'Miel', 'vegetarien'],
];

/** Ce qu'est le produit lui-même, quand sa liste manque ou ne se lit pas. */
function animalItself(categories: string[], title: string): AnalyzedIngredient | null {
  if (PLANT_AISLES.test(categories.join(' ')) || /\b(vegan|vegetal)/.test(title)) return null;
  const found = ANIMAL_AISLES.find(([r]) => categories.some((c) => r.test(c))) ?? TITLES.find(([r]) => r.test(title));
  return found ? { name: found[1], status: found[2] } : null;
}

/** Quand le nom ne se lit pas (phrase de l'emballage), on garde au moins ce qui pose problème. */
const FAMILIES: [RegExp, string][] = [[/lait|milk|lact|whey/, 'Lait'], [/beurre|butter/, 'Beurre'], [/creme|cream/, 'Crème'], [/fromage|cheese/, 'Fromage'], [/oeuf|egg|ovalb/, 'Œuf'], [/miel|honey/, 'Miel'], [/porc|pork|lard|jambon/, 'Porc'], [/veau|boeuf|beef/, 'Bœuf ou veau'], [/poulet|volaille|dinde|canard|chicken/, 'Volaille'], [/poisson|fish|thon|saumon/, 'Poisson'], [/gelatin/, 'Gélatine']];
const animalIn = (text: string) => FAMILIES.find(([r]) => r.test(plain(text)))?.[1] ?? 'Ingrédient d’origine animale';

/** Décide si un produit est vegan. `nameOf` donne le nom à afficher pour un ingrédient, vide s'il est illisible. */
export function judge(p: OffProduct, nameOf: (i: OffIngredient, status: IngredientStatus) => string): VeganAnalysis {
  const labels = p.labels_tags ?? [];
  const tags = p.ingredients_analysis_tags ?? [];
  const categories = p.categories_tags ?? [];
  const title = plain(`${p.product_name_fr ?? ''} ${p.product_name ?? ''}`);
  const animalTaste = ANIMAL_TASTE.test(title.replace(PLANT_MILK, ' '));
  const certified = labels.includes('en:vegan');

  const doubts: AnalyzedIngredient[] = [];
  let unreadable = false;
  let knownDoubt = false;
  const read = (i: OffIngredient): IngredientStatus => {
    if (isNotice(i)) return 'ok';
    const own = statusOf(i, animalTaste);
    if (own === 'doute' && i.text) {
      if (i.vegan === 'maybe') knownDoubt = true;
      const name = nameOf(i, own);
      if (name) doubts.push({ name, status: own });
      else unreadable = true;
    }
    return (i.ingredients ?? []).map(read).reduce(worse, own);
  };
  // Le vrai fautif est parfois rangé sous un mot général : « Colorant » devient « Colorant (carmin) ».
  const guilty = (i: OffIngredient, status: IngredientStatus): string => {
    const own = nameOf(i, status);
    if (statusOf(i, animalTaste) === status) return own || animalIn(i.text ?? '');
    const inner = (i.ingredients ?? []).find((c) => read(c) === status);
    const name = inner ? guilty(inner, status) : '';
    return own && name && !name.includes('(') && own.length + name.length < 40 ? `${own} (${name.toLowerCase().replace(/^e(\d)/, 'E$1')})` : name || own;
  };
  const ingredients = (p.ingredients ?? []).filter((i) => i.text).map((i) => {
    const status = read(i);
    return { name: status === 'non' || status === 'vegetarien' ? guilty(i, status) : nameOf(i, status), status };
  });
  if (ingredients.length && !doubts.some((d) => /\bD3?$/i.test(d.name)) && VITAMIN_D.test(p.ingredients_text_fr || p.ingredients_text || '')) doubts.push({ name: 'Vitamine D', status: 'doute' });
  const culprits = ingredients.filter((i) => i.status === 'non' || i.status === 'vegetarien');
  const uncertain = !ingredients.length && !certified;

  let verdict: ScanVerdict;
  if (culprits.length || tags.includes('en:non-vegan')) {
    // « Végétarien » seulement si une information le prouve : sans ingrédient identifié, on reste sur « pas vegan ».
    const proven = labels.includes('en:vegetarian') || tags.includes('en:vegetarian') || (culprits.length > 0 && culprits.every((c) => c.status === 'vegetarien'));
    const contradicted = tags.includes('en:non-vegetarian') || culprits.some((c) => c.status === 'non');
    verdict = proven && !contradicted ? 'vegetarien' : 'non_vegan';
  } else if (certified) {
    verdict = 'vegan';
  } else if (!ingredients.some((i) => i.name)) {
    // Rien de lisible : seules les familles à un ingrédient (eau, sucre, sel…) passent.
    verdict = categories.some((c) => SINGLE.includes(c)) && !DAIRY.test(title) && !MEAT.test(title) ? 'vegan' : 'inconnu';
  } else {
    // Du lait ou de l'œuf dans les allergènes, mais pas dans la liste : la fiche se contredit, on ne tranche pas.
    // Les simples traces, elles, sont souvent recopiées par erreur dans les allergènes.
    const traces = /trace|peut contenir|peuvent contenir|may contain/.test(plain(p.ingredients_text_fr || p.ingredients_text || ''));
    const allergen = !traces && !tags.includes('en:vegan') && (p.allergens_tags ?? []).some((a) => ANIMAL_ALLERGENS.includes(a));
    verdict = doubts.length || unreadable || allergen ? 'inconnu' : 'vegan';
  }

  const itself = verdict === 'inconnu' ? animalItself(categories, title) : null;
  if (itself) {
    ingredients.unshift(itself);
    culprits.push(itself);
    verdict = itself.status === 'non' ? 'non_vegan' : 'vegetarien';
  }

  const note = verdict !== 'vegan' || certified ? null : ingredients.some((i) => i.status === 'note') ? 'aromes' : categories.some((c) => SUGARS.includes(c)) ? 'sucre' : null;
  // On n'affiche ni l'illisible, ni deux fois le même nom.
  const shown = ingredients.filter((i, k) => i.name && ingredients.findIndex((o) => o.name.toLowerCase() === i.name.toLowerCase() && o.status === i.status) === k);
  return { verdict, knownDoubt, uncertain: uncertain && !itself, certified, unreadable: unreadable && verdict === 'inconnu', ingredients: shown, culprits: shown.filter((i) => i.status === 'non' || i.status === 'vegetarien'), doubts: verdict === 'inconnu' ? doubts : [], note };
}
