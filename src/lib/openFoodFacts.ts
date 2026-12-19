/**
 * Open Food Facts : données sous licence ODbL, attribution « Source : Open Food Facts » obligatoire.
 * API : https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
import type { ScanVerdict } from './database.types';

const API = 'https://world.openfoodfacts.org/api/v2/product';
const FIELDS = [
  'code', 'product_name', 'product_name_fr', 'brands', 'quantity', 'image_front_small_url', 'image_front_url',
  'labels_tags', 'ingredients_analysis_tags', 'ingredients', 'ingredients_text_fr', 'ingredients_text', 'allergens_tags',
].join(',');

export type OffIngredient = { text?: string; vegan?: string; vegetarian?: string; ingredients?: OffIngredient[] };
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
};

export type IngredientStatus = 'ok' | 'non' | 'doute' | 'vegetarien';
export type AnalyzedIngredient = { name: string; status: IngredientStatus };
export type VeganAnalysis = {
  verdict: ScanVerdict;
  /** Vrai si le verdict repose sur peu d'informations (pas de liste d'ingrédients). */
  uncertain: boolean;
  /** Le produit porte un label vegan (V-Label, Vegan Society…). */
  certified: boolean;
  ingredients: AnalyzedIngredient[];
  culprits: AnalyzedIngredient[];
  doubts: AnalyzedIngredient[];
};

/** Code EAN-8, EAN-13, UPC-A ou UPC-E valide (somme de contrôle). */
export function isValidBarcode(code: string) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

export async function fetchProduct(ean: string, signal?: AbortSignal): Promise<OffProduct | null> {
  const res = await fetch(`${API}/${encodeURIComponent(ean)}?fields=${FIELDS}&lc=fr`, {
    signal,
    headers: { 'User-Agent': 'VeganApp/1.0 (application mobile)' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts : ${res.status}`);
  const json = (await res.json()) as { status?: number; product?: OffProduct };
  return json.status === 1 && json.product ? json.product : null;
}

export function productName(p: OffProduct) {
  return p.product_name_fr || p.product_name || 'Produit sans nom';
}

function clean(text = '') {
  const t = text.replace(/[_*]/g, '').replace(/\s+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function statusOf(i: OffIngredient): IngredientStatus {
  if (i.vegan === 'no') return i.vegetarian === 'yes' ? 'vegetarien' : 'non';
  if (i.vegan === 'maybe') return 'doute';
  return 'ok';
}

/** Ingrédients de premier niveau, en remontant le pire statut des sous-ingrédients. */
function flatten(list: OffIngredient[] = []): AnalyzedIngredient[] {
  const rank: Record<IngredientStatus, number> = { ok: 0, doute: 1, vegetarien: 2, non: 3 };
  const worst = (i: OffIngredient): IngredientStatus =>
    [statusOf(i), ...(i.ingredients ?? []).map(worst)].reduce((a, b) => (rank[b] > rank[a] ? b : a), 'ok' as IngredientStatus);
  return list.filter((i) => i.text).map((i) => ({ name: clean(i.text), status: worst(i) }));
}

/** Décide si un produit est vegan à partir des labels et de l'analyse d'ingrédients d'Open Food Facts. */
export function analyzeVegan(p: OffProduct): VeganAnalysis {
  const labels = p.labels_tags ?? [];
  const tags = p.ingredients_analysis_tags ?? [];
  const ingredients = flatten(p.ingredients);
  const culprits = ingredients.filter((i) => i.status === 'non' || i.status === 'vegetarien');
  const doubts = ingredients.filter((i) => i.status === 'doute');
  const certified = labels.includes('en:vegan');
  const hasIngredients = ingredients.length > 0;

  let verdict: ScanVerdict;
  if (culprits.length > 0 || tags.includes('en:non-vegan')) {
    const vegetarian = culprits.every((c) => c.status === 'vegetarien') && !tags.includes('en:non-vegetarian');
    verdict = vegetarian || labels.includes('en:vegetarian') ? 'vegetarien' : 'non_vegan';
  } else if (certified || tags.includes('en:vegan')) {
    verdict = 'vegan';
  } else {
    verdict = 'inconnu';
  }
  // Un label vegan l'emporte sur un « peut-être » de l'analyse automatique.
  if (certified && culprits.length === 0) verdict = 'vegan';

  return { verdict, uncertain: !hasIngredients && !certified, certified, ingredients, culprits, doubts };
}
