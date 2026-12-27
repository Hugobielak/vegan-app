/**
 * Les fiches d'Open Food Facts viennent de photos d'emballages lues par des machines : guillemets perdus, codes HTML,
 * bouts de phrases, autres alphabets. Ici, on n'affiche que ce qui se lit vraiment comme un nom.
 */
const ENTITIES: Record<string, string> = { quot: '', amp: '&', apos: '’', lt: '', gt: '', nbsp: ' ', deg: '' };
const decode = (t: string) => t.replace(/&(?:#(\d+)|([a-z]+));?/gi, (all, code: string | undefined, name: string | undefined) => {
  if (code) return code === '39' ? '’' : '';
  return name && name.toLowerCase() in ENTITIES ? ENTITIES[name.toLowerCase()] : all;
});
/** Retire les autres alphabets, les symboles et les marques d'allergène ; remet les mots criés en minuscules. */
const letters = (t: string) => decode(t).replace(/[^\p{Script=Latin}\p{Mn}\d\s,.'’()%\-+&/°:!?]/gu, ' ').replace(/_/g, ' ').replace(/'/g, '’').replace(/\s+/g, ' ').trim();
const calm = (t: string) => t.replace(/\p{Lu}{3,}/gu, (w) => w.toLowerCase()).replace(/ (DE|DU|ET|EN|LA|LE|AU) /g, (w) => w.toLowerCase());
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Morceaux de phrase de l'emballage : notices, valeurs nutritionnelles, mentions légales. */
const PROSE = /peut contenir|peuvent contenir|contient |traces?\b|ingr[ée]dients?|agriculture|conserv(er|ation)|consommer|consulter|conseils?|veuillez|convient|suitable|enthalten|contains?\b|informations?|nutritionnel|valeurs?\b|[ée]nergie|portion|destin[ée]e?s|emballage|conditionn|produits?\b(?! laitier| de lact)|fabriqu|obtenu|bouteille|pr[ée]f[ée]rence|estimation|minimum|variations|certifi|programme|origine (ue|france|union)|voici|voir |temp[ée]rature|min[ée]ralisation|attention|weight|finished|utilisation|pour garder|contact|service|www|\bkcal\b|\bkj\b|\best\b|\bsont\b|\bvous\b|\bvotre\b|\bnotre\b/i;

/** Mots anglais courants que la base ne traduit pas toujours. */
const ENGLISH: Record<string, string> = {
  sugar: 'Sucre', salt: 'Sel', water: 'Eau', 'carbonated water': 'Eau gazeuse', 'palm oil': 'Huile de palme', 'sunflower oil': 'Huile de tournesol', 'rapeseed oil': 'Huile de colza',
  'vegetable oil': 'Huile végétale', 'vegetable oils': 'Huiles végétales', 'coconut oil': 'Huile de coco', 'olive oil': 'Huile d’olive', hazelnuts: 'Noisettes', almonds: 'Amandes', peanuts: 'Cacahuètes',
  chickpeas: 'Pois chiches', 'fat-reduced cocoa powder': 'Cacao maigre en poudre', 'cocoa powder': 'Cacao en poudre', 'cocoa butter': 'Beurre de cacao', 'cocoa mass': 'Pâte de cacao',
  'powdered rice syrup': 'Sirop de riz en poudre', 'glucose syrup': 'Sirop de glucose', 'agave syrup': 'Sirop d’agave', emulsifier: 'Émulsifiant', emulsifiers: 'Émulsifiants', lecithins: 'Lécithines',
  'soy lecithin': 'Lécithine de soja', flavouring: 'Arôme', flavourings: 'Arômes', flavoring: 'Arôme', 'natural flavouring': 'Arôme naturel', 'natural flavourings': 'Arômes naturels', 'natural flavors': 'Arômes naturels',
  wheat: 'Blé', 'wheat flour': 'Farine de blé', 'wheat starch': 'Amidon de blé', 'corn starch': 'Amidon de maïs', 'corn dextrose': 'Dextrose de maïs', rice: 'Riz', oats: 'Avoine', barley: 'Orge', soya: 'Soja', soybeans: 'Soja',
  spices: 'Épices', garlic: 'Ail', onion: 'Oignon', tomato: 'Tomate', tomatoes: 'Tomates', yeast: 'Levure', vinegar: 'Vinaigre', 'citric acid': 'Acide citrique', sweeteners: 'Édulcorants', sweetener: 'Édulcorant',
  thickener: 'Épaississant', stabiliser: 'Stabilisant', preservative: 'Conservateur', 'potassium sorbate': 'Sorbate de potassium', colour: 'Colorant', dyes: 'Colorants', 'dijon mustard': 'Moutarde de Dijon',
  milk: 'Lait', 'skimmed milk': 'Lait écrémé', 'skimmed milk powder': 'Lait écrémé en poudre', 'whey powder': 'Lactosérum en poudre', butter: 'Beurre', 'cooking butter': 'Beurre de cuisine', cream: 'Crème', cheese: 'Fromage', eggs: 'Œufs', egg: 'Œuf', honey: 'Miel', beeswax: 'Cire d’abeille', beewax: 'Cire d’abeille', gelatin: 'Gélatine',
};

/** Nom d'ingrédient propre, ou vide si le texte ne se lit pas. */
export function ingredientLabel(text = ''): string {
  // « Miel 2,9 % estimation » : le chiffre et sa mention s'enlèvent, le nom reste.
  const raw = text.replace(/\s*<?\d+([.,]\d+)?\s?%\s*(estimation)?/gi, ' ').trim();
  let t = letters(raw)
    .replace(/\(.*$/, '')
    .replace(/\b(issue?s?|obtenue?s?) (de|du|des|d’).*$/i, '')
    .replace(/\s\d+([.,]\d+)?\s?%.*$/, '')
    .replace(/^[^\p{L}]+/u, '')
    // Chiffre d'un renvoi en bas d'étiquette (« Ail1 »).
    .replace(/(\p{Ll}{3})\d$/u, '$1')
    .replace(/[^\p{L}\d]+$/u, '')
    .replace(/^(de la|de l’|du|des|de|d’|et|dont)\s?(?=\p{L}{3})/iu, '')
    .trim();
  t = calm(t);
  // Un code d'additif reste un code (« E471 »).
  const additive = /^e\s?(\d{3,4}[a-z]*)$/i.exec(t);
  if (additive) return `E${additive[1].toLowerCase()}`;
  const count = (t.match(/\p{L}/gu) ?? []).length;
  const lost = (raw.match(/\p{L}/gu) ?? []).length - (letters(raw).match(/\p{L}/gu) ?? []).length;
  if (count < 3 || lost > count || t.length > 58 || PROSE.test(raw)) return '';
  return ENGLISH[t.toLowerCase()] ?? capital(t);
}

/** Nom de produit propre : sans poids en tête, sans majuscules criées, sans autre alphabet. */
export function productLabel(raw = ''): string {
  let t = letters(raw).replace(/\s*\*+/g, '');
  const loud = t === t.toUpperCase() && /\p{L}{4}/u.test(t);
  t = t.replace(/^(pet\s+|can\s+|ble\s+)?\d+([.,]\d+)?\s?(g|kg|cl|ml|l)\b\s*(pet\b|can\b|lt\b)?\s*/i, '').replace(/^pet\s+/i, '').replace(/[\s,\-/:]+$/, '').replace(/^[\s,\-/:.]+/, '');
  if (loud) t = t.toLowerCase().replace(/(^|[\s\-(])(\p{L})(?=\p{L}{2})/gu, (_, before: string, l: string) => before + l.toUpperCase());
  return /\p{L}{2}/u.test(t) ? capital(t) : '';
}
type Part = { text: string; ingredients?: Part[] };
/** Découpe une liste d'emballage : virgules, points-virgules, deux-points et parenthèses, sans toucher à « 1,5 % ». */
export function splitList(raw = ''): Part[] {
  if (!raw.trim()) return [];
  const text = decode(raw).replace(/^[^:]{0,80}ingr[ée]dients?\s*:/i, '').replace(/\d+([.,]\d+)?\s?%/g, ' ').replace(/[*_]/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
  const parts: Part[] = [];
  let depth = 0;
  let name = '';
  let inner = '';
  const push = () => {
    const [head, ...rest] = name.split(':');
    const nested = [...(rest.length ? splitList(rest.join(',')) : []), ...splitList(inner)];
    if (head.trim()) parts.push({ text: head.trim(), ...(nested.length ? { ingredients: nested } : {}) });
    else parts.push(...nested);
    name = '';
    inner = '';
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' && depth++ === 0) continue;
    if (c === ')') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) { inner += ','; continue; }
    }
    if (depth) inner += c;
    else if (c === ',' || c === ';' || c === '\n' || (c === '.' && !/\d/.test(text[i + 1] ?? ''))) push();
    else name += c;
  }
  push();
  return parts;
}

/** Texte brut de la liste, quand elle n'est pas découpée. */
export function listLabel(raw = ''): string {
  const t = calm(letters(raw));
  const count = (s: string) => (s.match(/\p{L}/gu) ?? []).length;
  return count(t) > 3 && count(t) * 2 > count(raw) ? t : '';
}
