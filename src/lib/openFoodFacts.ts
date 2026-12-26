/**
 * Open Food Facts : données sous licence ODbL, attribution « Source : Open Food Facts » obligatoire.
 * API : https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
import { ingredientLabel, productLabel, splitList } from './label';
import { readLocal, writeLocal } from './storage';
import { judge, type VeganAnalysis } from './verdict';

const API = 'https://world.openfoodfacts.org/api/v2/product';
const FIELDS = [
  'code', 'product_name', 'product_name_fr', 'brands', 'quantity', 'image_front_small_url', 'image_front_url',
  'labels_tags', 'ingredients_analysis_tags', 'ingredients', 'ingredients_text_fr', 'ingredients_text', 'allergens_tags',
  'categories_tags', 'ingredients_tags', 'ingredients_tags_fr', 'ingredients_lc',
].join(',');

export type OffIngredient = { id?: string; text?: string; vegan?: string; vegetarian?: string; ingredients?: OffIngredient[] };
export type OffProduct = {
  code: string;
  product_name?: string;
  product_name_fr?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
  image_front_url?: string;
  labels_tags?: string[];
  ingredients_analysis_tags?: string[];
  ingredients?: OffIngredient[];
  ingredients_text_fr?: string;
  ingredients_text?: string;
  allergens_tags?: string[];
  categories_tags?: string[];
  /** Deux listes parallèles : identifiants, puis noms français. */
  ingredients_tags?: string[];
  ingredients_tags_fr?: string[];
  /** Langue de la liste d'ingrédients enregistrée. */
  ingredients_lc?: string;
};

/** Code EAN-8, EAN-13, UPC-A ou UPC-E valide (somme de contrôle). */
export function isValidBarcode(code: string) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

const TIMEOUT_MS = 12_000;
const CACHE_KEY = 'produits.v2';
const CACHE_MAX = 40;
const CACHE_FRESH_MS = 24 * 3600 * 1000;
type CachedProduct = { ean: string; at: number; product: OffProduct };

let cache: CachedProduct[] | null = null;
const products = () => (cache ??= readLocal<CachedProduct[]>(CACHE_KEY, []));

/** Produit déjà consulté sur ce téléphone (affichage immédiat, vignettes de l'historique). */
export function cachedProduct(ean: string) {
  return products().find((c) => c.ean === ean)?.product ?? null;
}

async function requestProduct(ean: string, signal?: AbortSignal): Promise<OffProduct | null> {
  // Sans limite de temps, un réseau très lent laisserait l'écran de chargement affiché sans fin.
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);
  try {
    const res = await fetch(`${API}/${encodeURIComponent(ean)}?fields=${FIELDS}&lc=fr&tags_lc=fr`, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'VeganApp/1.0 (application mobile)' },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Open Food Facts : ${res.status}`);
    // Débordé, le serveur répond parfois une page web à la place des données.
    if (!res.headers.get('content-type')?.includes('json')) throw new Error('Open Food Facts : réponse illisible');
    const json = (await res.json()) as { status?: number; product?: OffProduct };
    return json.status === 1 && json.product ? json.product : null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

/** Fiche produit : copie du jour si on l'a, sinon le réseau, sinon la dernière copie connue. */
export async function fetchProduct(ean: string, signal?: AbortSignal): Promise<OffProduct | null> {
  const known = products().find((c) => c.ean === ean);
  if (known && Date.now() - known.at < CACHE_FRESH_MS) return known.product;
  try {
    // Une deuxième chance avant d'annoncer une panne : les refus du serveur durent rarement.
    const product = await requestProduct(ean, signal).catch(async (e) => {
      if (signal?.aborted) throw e;
      await new Promise((next) => setTimeout(next, 1200));
      if (signal?.aborted) throw e;
      return requestProduct(ean, signal);
    });
    if (product) {
      cache = [{ ean, at: Date.now(), product }, ...products().filter((c) => c.ean !== ean)].slice(0, CACHE_MAX);
      writeLocal(CACHE_KEY, cache);
    }
    return product;
  } catch (e) {
    if (known && !signal?.aborted) return known.product;
    throw e;
  }
}

export function productName(p: OffProduct) {
  const brand = productLabel(p.brands?.split(',')[0]);
  return productLabel(p.product_name_fr) || productLabel(p.product_name) || (brand ? `Produit ${brand}` : 'Produit sans nom');
}

// Open Food Facts nomme les additifs par leur code. Voici ceux dont l'origine compte ici, ou très courants.
const ADDITIVES: Record<string, string> = {
  e101: 'Riboflavine (E101)', e101i: 'Riboflavine (E101)', e120: 'Carmin (E120)', e270: 'Acide lactique (E270)', e300: 'Vitamine C (E300)', e322: 'Lécithines (E322)', e322i: 'Lécithine (E322)',
  e330: 'Acide citrique (E330)', e415: 'Gomme xanthane (E415)', e418: 'Gomme gellane (E418)', e422: 'Glycérol (E422)', e428: 'Gélatine', e440: 'Pectines (E440)', e441: 'Gélatine',
  e471: 'Mono- et diglycérides (E471)', e901: 'Cire d’abeille (E901)', e904: 'Gomme-laque (E904)', e920: 'L-cystéine (E920)', e966: 'Lactitol (E966)', e1105: 'Lysozyme (E1105)',
};

/** Nom français d'un ingrédient, quand l'emballage enregistré est dans une autre langue (« sugar » : « sucre »). */
function frenchNames(p: OffProduct) {
  // Liste déjà en français : les mots de l'emballage sont les plus clairs.
  if (p.ingredients_lc === 'fr') return () => undefined;
  const ids = p.ingredients_tags ?? [];
  const names = p.ingredients_tags_fr ?? [];
  return (i: OffIngredient) => {
    const name = i.id ? names[ids.indexOf(i.id)] : undefined;
    if (name && /^e\d+[a-z]*$/i.test(name)) return ADDITIVES[name.toLowerCase()] ?? name.toUpperCase();
    return name && !/^[a-z]{2}:/.test(name) ? name : undefined;
  };
}

/** Nom dans une phrase : minuscule au début, sans abîmer « E322 ». */
export const inSentence = (name: string) => (/^E\d/.test(name) ? name : name === name.toUpperCase() ? name.toLowerCase() : name.charAt(0).toLowerCase() + name.slice(1));

/** Décide si un produit est vegan, avec des noms d'ingrédients en français. */
export function analyzeVegan(p: OffProduct): VeganAnalysis {
  const french = frenchNames(p);
  const foreign = !!p.ingredients_lc && p.ingredients_lc !== 'fr';
  const base = judge(p, (i, status) => {
    const name = french(i);
    if (!name && foreign && status === 'note') return 'Arômes';
    // Un mot étranger sans traduction ne dit rien à la personne : on ne le montre que s'il compte pour le verdict.
    return !name && foreign && status === 'ok' ? '' : ingredientLabel(name ?? i.text);
  });
  // La base découpe la liste dans une seule langue, parfois l'espagnol, alors que l'étiquette française existe : on lit les deux.
  if (!foreign || !p.ingredients_text_fr) return base;
  const ingredients = splitList(p.ingredients_text_fr);
  if (!ingredients.some((i) => ingredientLabel(i.text))) return base;
  const label = judge({ ...p, ingredients }, (i) => ingredientLabel(i.text));
  // Un ingrédient animal vu dans l'une des deux listes suffit. Sinon, l'étiquette française lève les doutes nés d'une autre langue.
  if (label.culprits.length) return label.verdict === base.verdict || !base.culprits.length ? label : base;
  // Même réponse : on montre les noms français de l'étiquette.
  if (label.verdict === base.verdict && !label.unreadable) return label;
  if (base.culprits.length || base.verdict !== 'inconnu' || base.knownDoubt) return base;
  return label;
}
