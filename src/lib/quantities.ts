export type Ingredient = { q: number | null; unit: string | null; name: string };
export type Amount = Pick<Ingredient, 'q' | 'unit'>;

const NB = '\u00A0';
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

// Unité affichée, puis les façons de l'écrire. L'ordre compte : les plus longues d'abord.
const UNITS: [string, string][] = [
  ['c. à s.', "c(?:uill[eè]res?|\\.)?\\s?[àa]\\s?s(?:oupe|\\.)?|cs"],
  ['c. à c.', "c(?:uill[eè]res?|\\.)?\\s?[àa]\\s?c(?:af[ée]|\\.)?|cc"],
  ['kg', 'kilos?|kg'], ['mg', 'mg'], ['g', 'grammes?|gr|g'],
  ['ml', 'ml'], ['cl', 'cl'], ['dl', 'dl'], ['l', 'litres?|l'],
  ['boîte', 'bo[iî]tes?'], ['sachet', 'sachets?'], ['paquet', 'paquets?'], ['bouteille', 'bouteilles?'], ['pot', 'pots?'], ['brique', 'briques?'],
  ['botte', 'bottes?'], ['bouquet', 'bouquets?'], ['gousse', 'gousses?'], ['tranche', 'tranches?'], ['tige', 'tiges?'], ['branche', 'branches?'], ['feuille', 'feuilles?'], ['morceau', 'morceaux?'],
  ['poignée', 'poign[ée]es?'], ['pincée', 'pinc[ée]es?'], ['verre', 'verres?'], ['tasse', 'tasses?'],
];
const UNIT_RES = UNITS.map(([unit, re]) => [unit, new RegExp(`^(?:${re})(?=\\s|$|\\d)`, 'i')] as const);
const NUMBER = /^(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔])?|^([½¼¾⅓⅔])/;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function readAmount(text: string): { amount: Amount; rest: string } | null {
  const m = text.match(NUMBER);
  if (!m) return null;
  const q = m[1] ? Number(m[1]) / (Number(m[2]) || 1) : m[5] ? FRACTIONS[m[5]] : Number(m[3].replace(',', '.')) + (m[4] ? FRACTIONS[m[4]] : 0);
  let rest = text.slice(m[0].length).trim();
  for (const [unit, re] of UNIT_RES) {
    const u = rest.match(re);
    if (!u) continue;
    rest = rest.slice(u[0].length).trim();
    return { amount: { q, unit }, rest };
  }
  return { amount: { q, unit: null }, rest: rest.replace(/^x\s+/i, '') };
}

/** « 200 g de tofu », « Tofu 200 g », « 1/2 oignon », « 2 c. à s. d'huile », « Sel ». */
export function parseIngredient(input: string): Ingredient {
  const text = input.replace(/\s+/g, ' ').replace(/^[-•*·]\s*/, '').trim();
  const head = readAmount(text);
  if (head?.rest) return { ...head.amount, name: capital(head.rest.replace(/^(?:de |d['’])\s*/i, '')) };
  const tail = text.match(/^(.*\D)\s+x?\s?([\d½¼¾⅓⅔].*)$/i);
  const end = tail ? readAmount(tail[2]) : null;
  if (tail && end && !end.rest) return { ...end.amount, name: capital(tail[1].replace(/\s*[:,-]$/, '').trim()) };
  return { q: null, unit: null, name: capital(text) };
}

const INVARIABLE = new Set(['kg', 'mg', 'g', 'ml', 'cl', 'dl', 'l', 'c. à s.', 'c. à c.']);

function number(q: number, unit: string | null) {
  if (unit === 'g' || unit === 'ml' || unit === 'mg') return String(q > 20 ? Math.round(q / 5) * 5 : Math.max(1, Math.round(q)));
  const whole = Math.floor(q + 0.04);
  const part = q - whole;
  if (unit !== 'kg' && unit !== 'l' && unit !== 'cl' && unit !== 'dl') {
    const near = Object.entries(FRACTIONS).find(([, v]) => Math.abs(part - v) < 0.045);
    if (!whole && part < 0.18) return 'un peu';
    if (near) return whole ? `${whole}${NB}${near[0]}` : near[0];
  }
  if (unit === 'kg' || unit === 'l') return String(Math.round(q * 20) / 20 || 0.05).replace('.', ',');
  return String(Math.round(q * 10) / 10 || 0.1).replace('.', ',');
}

export function formatAmount({ q, unit }: Amount): string {
  if (q === null) return '';
  if (unit === 'g' && q >= 1000) return formatAmount({ q: q / 1000, unit: 'kg' });
  if (unit === 'cl' && q >= 100) return formatAmount({ q: q / 100, unit: 'l' });
  if (!unit) return number(q, null);
  const label = INVARIABLE.has(unit) || q < 2 ? unit : unit.endsWith('eau') ? `${unit}x` : `${unit}s`;
  return `${number(q, unit)}${NB}${label}`;
}

/** Remet l'ingrédient sous une forme qu'on peut corriger au clavier, sans arrondir. */
export const writeIngredient = ({ q, unit, name }: Ingredient) => [q === null ? '' : String(Math.round(q * 1000) / 1000).replace('.', ','), unit ?? '', name].filter(Boolean).join(' ');

export const scale = <T extends Amount>(a: T, factor: number): T => ({ ...a, q: a.q === null ? null : a.q * factor });

const BASE: Record<string, [string, number]> = { kg: ['g', 1000], l: ['cl', 100], dl: ['cl', 10], ml: ['cl', 0.1] };
// On n'achète pas « 2 cuillères d'huile » : ces unités ne vont pas dans la liste de courses.
export const KITCHEN_ONLY = new Set(['c. à s.', 'c. à c.', 'pincée', 'poignée', 'verre', 'tasse', 'morceau']);

/** Additionne pour les courses : « 200 g » et « 0,3 kg » donnent « 500 g », « ½ » et « 1 » donnent « 2 ». */
export function sumForShopping(amounts: Amount[]): string | null {
  const totals = new Map<string | null, number>();
  for (const { q, unit } of amounts) {
    if (q === null || (unit && KITCHEN_ONLY.has(unit))) continue;
    const [u, k] = (unit && BASE[unit]) || [unit, 1];
    totals.set(u, (totals.get(u) ?? 0) + q * k);
  }
  const parts = [...totals].map(([unit, q]) => formatAmount({ unit, q: unit === 'g' || unit === 'cl' ? q : Math.ceil(q - 0.01) }));
  return parts.length ? parts.join(' + ') : null;
}

/** Relit une quantité déjà affichée dans la liste (« 200 g + 1 boîte »). Null si on ne la comprend pas en entier. */
export function readQuantity(text: string): Amount[] | null {
  const parts = text.split(' + ').map((p) => readAmount(p.replace(/\u00A0/g, ' ').trim()));
  return parts.every((p) => p && !p.rest) ? parts.map((p) => p!.amount) : null;
}

const MINUTES = /(\d+)(?:\s*(?:à|-|–)\s*(\d+))?\s*(h(?:eures?)?|min(?:utes?)?|mn|s(?:ec(?:ondes?)?)?)(?![a-zà-ÿ])\s*(\d{1,2})?/i;

/** Minuteur trouvé dans le texte d'une étape : « laisse mijoter 15 min » donne 900 secondes. */
export function findTimer(text: string): number | null {
  const m = text.match(MINUTES);
  if (!m) return null;
  const n = Number(m[2] ?? m[1]);
  const unit = m[3].toLowerCase();
  if (unit.startsWith('h')) return n * 3600 + (m[4] ? Number(m[4]) * 60 : 0);
  return unit.startsWith('s') ? n : n * 60;
}
