import { PLANT_MILK, plain } from './verdict';

/** D'où vient un ingrédient animal, d'après son nom affiché. */
export type Origin = 'lait' | 'oeuf' | 'miel' | 'cire' | 'ruche' | 'carmin' | 'laque' | 'gelatine' | 'poisson' | 'viande';

// L'ordre compte : « bouillon (os de porc) » avant tout mot plus général.
const WORDS: [Origin, RegExp][] = [
  ['gelatine', /\bgelatin|\be ?(428|441)\b/],
  ['carmin', /\b(carmins?|carmine|cochenille|cochineal)\b|\be ?120\b/],
  ['laque', /\b(gomme laque|shellac)\b|\be ?904\b/],
  ['cire', /\b(cires? d abeilles?|beeswax|cera alba)\b|\be ?901\b/],
  ['miel', /\b(miels?|honey|honig|miele)\b/],
  ['ruche', /\b(propolis|gelee royale|abeilles?)\b/],
  ['oeuf', /\b(oeufs?|ovalbumine|ovoproduits?|albumen|eggs?|eier|ei|eigelb|huevos?|lysozyme)\b|\be ?1105\b/],
  ['poisson', /\b(poissons?|fish|saumons?|thon|bonite|anchois|cabillaud|morue|colin|merlu|merlan|sardin(es?|a)|maquereaux?|harengs?|truites?|surimi|fumet|nuoc mam|crevettes?|gambas|crabes?|homards?|moules|huitres?|calamars?|fruits de mer|crustaces?|mollusques?)\b/],
  ['viande', /\b(viandes?|boeuf|veau|porc|jambon|lard|lardons?|bacon|saindoux|poulet|poule|volailles?|dinde|canard|agneau|merguez|chorizo|saucisses?|saucissons?|beef|pork|chicken|ham|meat)\b/],
  ['lait', /\b(laits?|lactes?|laitieres?|laitiers?|lactoserum|lactose|petit lait|babeurre|beurres?|butyrique|cremes?|fromages?|yaourts?|caseines?|caseinates?|emmental|edam|grana padano|parmesan|parmigiano|pecorino|mozzarella|cheddar|gruyere|mascarpone|ricotta|burrata|roquefort|camembert|feta|kefir|skyr|ghee|whey|milk|butter|cream|cheese|casein|milch\w*|\w*milch\w*|kase|kaas)\b/],
];

/** Toutes les origines lues dans le nom. « Œufs de poules » vient de l'œuf, pas de la viande. */
export function originsOf(name: string): Origin[] {
  const text = plain(name).replace(PLANT_MILK, ' ');
  const found = WORDS.filter(([, r]) => r.test(text)).map(([o]) => o);
  return found.filter((o) => !(o === 'viande' && found.includes('oeuf')) && !(o === 'ruche' && found.includes('cire')));
}

const LABEL: Partial<Record<Origin, string>> = {
  lait: 'Produit laitier', oeuf: 'Vient de l’œuf', miel: 'Vient des abeilles', cire: 'Vient des abeilles', ruche: 'Vient des abeilles', carmin: 'Vient d’insectes', laque: 'Vient d’insectes',
};

/** Étiquette à droite de l'ingrédient. Si l'origine n'est pas sûre, ou déjà dite par le nom, on reste général. */
export function originLabel(name: string) {
  const [origin, ...others] = originsOf(name);
  if (!origin || others.length || (origin === 'oeuf' && /oeufs?/.test(plain(name)))) return 'Origine animale';
  return LABEL[origin] ?? 'Origine animale';
}
