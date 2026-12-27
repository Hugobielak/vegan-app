import { parseIngredient, writeIngredient, type Ingredient } from './quantities';
import { veganSwap } from './veganCheck';

type Form = 'm' | 'f' | 'mp' | 'fp';
/** Genre de chaque remplaçant, pour accorder l'article dans les étapes. */
const FORMS: Record<string, Form> = {
  'Margarine végétale': 'f', 'Crème de soja': 'f', 'Levure maltée': 'f', 'Protéines de soja': 'fp', 'Sauce soja': 'f', 'Meringue à l’aquafaba': 'f', 'Biscuits vegan': 'mp',
};
const MEATS = ['Protéines de soja', 'Tofu ferme', 'Tofu fumé'];

/** Le remplaçant, à la bonne dose. */
function swapped(line: string, swap: string): Ingredient {
  const i = parseIngredient(line);
  // Un œuf vaut 60 g de tofu soyeux. L'agar-agar prend beaucoup plus que la gélatine. Les protéines de soja triplent dans l'eau.
  if (swap === 'Tofu soyeux') return i.unit === 'g' ? { ...i, name: swap } : { name: swap, q: (i.q ?? 1) * 60, unit: 'g' };
  if (swap === 'Agar-agar') return { name: swap, q: 2, unit: 'g' };
  if (swap === 'Protéines de soja' && i.q !== null && (i.unit === 'g' || i.unit === 'kg')) return { name: swap, q: Math.max(10, Math.round((i.q * (i.unit === 'kg' ? 1000 : 1)) / 30) * 10), unit: 'g' };
  return { ...i, name: swap };
}

// Noms tels qu'ils apparaissent dans les étapes. Ni les œufs ni la gélatine : « sépare les blancs des jaunes » ne se traduit pas mot à mot.
// « La crème » toute seule reste telle quelle : elle peut désigner la préparation, et celle de soja est aussi une crème.
const NOUNS = [
  '(?:blancs?|filets?|cuisses?|escalopes?|morceaux|dés|tranches|lamelles) de (?:poulet|dinde|canard|veau|porc|b(?:œ|oe)uf|saumon|jambon|bacon|viande|volaille)',
  'lardons?(?: fumés?| allumettes?| natures?)?', 'jambon(?: blanc| cru| fumé)?', 'bacon', 'chorizo', 'saucisses?', 'merguez', 'poulet', 'dinde', 'canard', 'escalopes?', 'veau', 'b(?:œ|oe)uf(?: haché)?', 'viande(?: hachée)?', 'volaille', 'agneau', 'porc', 'steaks?(?: hachés?)?',
  'saumon(?: fumé)?', 'thon', 'cabillaud', 'poissons?', 'crevettes?',
  'lait(?: entier| demi-écrémé)?', 'beurre(?: fondu| mou| pommade| froid)?', 'crème(?: fraîche| liquide| épaisse| entière| fleurette)+', 'yaourts?', 'miel', 'mascarpone', 'ricotta', '(?:parmesan|gruyère|emmental|comté|mozzarella)(?: râpée?)?', 'feta', 'chèvre', 'fromage(?: râpé| frais)?',
].join('|');
const ARTICLES = 'de la |de l[\'’]|à la |à l[\'’]|les |le |la |l[\'’]|des |du |de |d[\'’]|aux |au |une |un |votre |vos |ta |ton |tes |cette |ces |ce ';
// « Lait de coco », « beurre de cacahuète », « crème pâtissière » : ce ne sont pas ces ingrédients-là.
const IN_TEXT = new RegExp(`(?<!\\p{L})(${ARTICLES})?(${NOUNS})(?!\\p{L}|[’']| (?:de |d[’']|végéta|vegan|anglaise|pâtissière|chantilly|au beurre))`, 'giu');

const pick = (form: Form, [m, f, p]: [string, string, string]) => (form === 'm' ? m : form === 'f' ? f : p);
function article(old: string, form: Form, vowel: boolean) {
  const a = old.trim().toLowerCase().replace('’', '\'');
  if (['le', 'la', 'les', 'l\''].includes(a)) return vowel ? 'l’' : pick(form, ['le ', 'la ', 'les ']);
  if (['du', 'de la', 'de l\'', 'des', 'un', 'une'].includes(a)) return vowel ? 'de l’' : pick(form, ['du ', 'de la ', 'des ']);
  if (a === 'de' || a === 'd\'') return vowel ? 'd’' : 'de ';
  if (['au', 'aux', 'à la', 'à l\''].includes(a)) return vowel ? 'à l’' : pick(form, ['au ', 'à la ', 'aux ']);
  if (a === 'votre' || a === 'vos') return pick(form, ['votre ', 'votre ', 'vos ']);
  if (['ta', 'ton', 'tes'].includes(a)) return pick(form, ['ton ', 'ta ', 'tes ']);
  return pick(form, ['ce ', 'cette ', 'ces ']);
}

function rewrite(step: string, used: Set<string>) {
  return step.replace(IN_TEXT, (whole, before: string | undefined, noun: string) => {
    // « Morceaux de poulet » : c'est le poulet qui décide.
    const own = veganSwap(noun) ?? veganSwap(noun.replace(/^.* de /i, ''));
    const meat = /viande|volaille|escalope|morceaux/i.test(noun) || (own && MEATS.includes(own));
    const swap = own && used.has(own) ? own : meat ? MEATS.find((m) => used.has(m)) : undefined;
    if (!swap) return whole;
    const name = swap.charAt(0).toLowerCase() + swap.slice(1);
    const text = (before ? article(before, FORMS[swap] ?? 'm', name.startsWith('a')) : '') + name;
    return /^\p{Lu}/u.test(whole) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  });
}

export type Swap = { from: string; to: string };
type Text = { title: string; ingredients: string[]; steps: string[] };

export const swapsOf = (ingredients: string[]): Swap[] => ingredients.flatMap((line) => {
  const from = parseIngredient(line).name;
  const to = veganSwap(from);
  return to ? [{ from, to }] : [];
});

/** Remplace les ingrédients animaux, puis les nomme de la même façon dans les étapes. */
export function veganize<T extends Text>(recipe: T): T {
  const used = new Set(swapsOf(recipe.ingredients).map((s) => s.to));
  if (!used.size) return recipe;
  const list: (Ingredient | string)[] = [];
  for (const line of recipe.ingredients) {
    const swap = veganSwap(parseIngredient(line).name);
    if (!swap) {
      list.push(line);
      continue;
    }
    const next = swapped(line, swap);
    // Blancs et jaunes d'œufs deviennent une seule ligne de tofu soyeux.
    const twin = list.findIndex((o) => typeof o !== 'string' && o.name === next.name && o.unit === next.unit);
    const first = list[twin];
    if (first && typeof first !== 'string') list[twin] = { ...first, q: next.name === 'Agar-agar' ? first.q : first.q === null || next.q === null ? (first.q ?? next.q) : first.q + next.q };
    else list.push(next);
  }
  const title = /vegan|végéta/i.test(recipe.title) ? recipe.title : `${recipe.title.slice(0, 64)}, version vegan`;
  return { ...recipe, title, ingredients: list.map((l) => (typeof l === 'string' ? l : writeIngredient(l))), steps: recipe.steps.map((s) => rewrite(s, used)) };
}

/** Une étape qui parle encore d'œufs ou de gélatine demande un geste différent : on le signale, sans inventer. */
export const toAdapt = (step: string) => (/(?<!\p{L})(œufs?|oeufs?|jaunes|blancs en neige|blancs)(?!\p{L})/iu.test(step) ? 'œuf' : /gélatine/i.test(step) ? 'gélatine' : null);
