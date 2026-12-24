/**
 * Import d'une recette depuis le lien d'un site. La plupart des sites de cuisine décrivent leurs recettes
 * dans la page au format schema.org « Recipe » (JSON-LD) : on lit ce bloc, sans jamais exécuter la page.
 */
export type Imported = { title: string; image: string | null; minutes: number | null; servings: number | null; ingredients: string[]; steps: string[]; link: string };
export type ImportProblem = 'lien' | 'video' | 'reseau' | 'absente';
type Json = Record<string, unknown>;

const TIMEOUT_MS = 15_000;
const VIDEO = /(^|\.)(tiktok\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|pinterest\.[a-z.]+|pin\.it)$/;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', iuml: 'ï', ucirc: 'û', ugrave: 'ù', oelig: 'œ', deg: '°', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '-', mdash: '-', frac12: '½', frac14: '¼', frac34: '¾' };

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);

/** Le site d'où vient la recette : « marmiton.org ». */
export const siteOf = (link: string) => link.replace(/^https?:\/\/(www\.)?/, '').replace(/[/?#:].*$/, '');

/** Garde le premier lien d'un texte collé (« Regarde cette recette : https://… »), toujours en https. */
export function readLink(text: string): string | null {
  const found = text.match(/https?:\/\/[^\s<>"]+/i)?.[0] ?? text.trim().match(/^(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?$/i)?.[0];
  if (!found) return null;
  const link = found.replace(/^http:/i, 'https:').replace(/[).,;!]+$/, '');
  return /^https:/i.test(link) ? link : `https://${link}`;
}

function decode(s: string) {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (!code.startsWith('#')) return ENTITIES[code] ?? ENTITIES[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
}

/** Texte simple : sans balises, et sans les codes HTML, parfois encodés deux fois. */
const clean = (v: unknown) => decode(decode(String(v ?? ''))).replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n').replace(/<[^>]*>/g, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();

function isRecipe(v: unknown): v is Json {
  return isObject(v) && listOf(v['@type']).some((t) => /(^|\/)Recipe$/.test(String(t)));
}

/** La recette peut être rangée dans une liste, un « @graph » ou la page elle-même. */
function findRecipe(v: unknown, depth = 0): Json | null {
  if (depth > 6) return null;
  if (isRecipe(v)) return v;
  for (const child of Array.isArray(v) ? v : isObject(v) ? Object.values(v) : []) {
    const found = typeof child === 'object' ? findRecipe(child, depth + 1) : null;
    if (found) return found;
  }
  return null;
}

function parse(text: string): unknown {
  const body = text.replace(/^\s*(<!--|<!\[CDATA\[)/, '').replace(/(-->|\]\]>)\s*$/, '').trim();
  try {
    return JSON.parse(body);
  } catch {
    try {
      // Certains sites laissent de vrais retours à la ligne dans les textes, ce que JSON interdit.
      return JSON.parse(body.replace(/[\u0000-\u001f]+/g, ' '));
    } catch {
      return null;
    }
  }
}

/** « PT1H30M » donne 90. */
function minutesOf(v: unknown): number | null {
  const m = String(v ?? '').match(/^P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:[\d.]+S)?)?$/i);
  const n = m ? Math.round(Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)) : 0;
  return n || null;
}

function imageOf(v: unknown): string | null {
  for (const i of listOf(v)) {
    const url = isObject(i) ? listOf(i.url ?? i.contentUrl)[0] : i;
    if (typeof url === 'string' && /^(https?:)?\/\//.test(url)) return decode(url).replace(/^(http:)?\/\//, 'https://');
  }
  return null;
}

function stepsOf(v: unknown): string[] {
  return listOf(v).flatMap((s) => {
    if (isObject(s)) return s.itemListElement ? stepsOf(s.itemListElement) : stepsOf(s.text ?? s.name ?? s.description);
    return clean(s).split('\n');
  }).map((l) => l.replace(/^\s*(?:étape\s*)?\d+\s*[.):-]\s*(?=\D)/i, '').trim()).filter((l) => l && !/^étape\s*\d*\s*:?$/i.test(l));
}

/** Lit la recette dans le code d'une page. Null si le site ne la décrit pas. */
export function readRecipePage(html: string, link: string): Imported | null {
  for (const [, body] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const r = findRecipe(parse(body));
    if (!r) continue;
    const title = clean(r.name ?? r.headline).replace(/\n/g, ' ');
    const ingredients = listOf(r.recipeIngredient ?? r.ingredients).flatMap((i) => clean(i).split('\n')).map((i) => i.replace(/\( +/g, '(').replace(/ +\)/g, ')').trim()).filter(Boolean);
    if (!title || !ingredients.length) continue;
    const parts = (minutesOf(r.prepTime) ?? 0) + (minutesOf(r.cookTime) ?? 0);
    const servings = listOf(r.recipeYield).map((y) => Number(String(y).match(/\d+/)?.[0])).find((n) => n > 0 && n <= 24);
    return { title, image: imageOf(r.image), minutes: minutesOf(r.totalTime) ?? (parts || null), servings: servings ?? null, ingredients, steps: stepsOf(r.recipeInstructions), link };
  }
  return null;
}

export async function importRecipe(text: string): Promise<Imported | ImportProblem> {
  const link = readLink(text);
  if (!link) return 'lien';
  if (VIDEO.test(siteOf(link).toLowerCase())) return 'video';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(link, { signal: ctrl.signal, headers: { Accept: 'text/html', 'Accept-Language': 'fr' } });
    if (!res.ok) return 'reseau';
    return readRecipePage(await res.text(), link) ?? 'absente';
  } catch {
    return 'reseau';
  } finally {
    clearTimeout(timer);
  }
}
