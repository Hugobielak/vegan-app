import { useSyncExternalStore } from 'react';
import { listFinished, markActive } from './habits';
import { readQuantity, sumForShopping, type Amount, type Ingredient } from './quantities';
import { readLocal, writeLocal } from './storage';

/**
 * Liste de courses, gardée sur le téléphone : elle marche sans réseau, au fond du magasin.
 * La synchronisation avec la table `shopping_items` viendra avec le menu de la semaine et la sauvegarde du compte.
 */
export type CourseItem = {
  id: string; name: string; quantity: string | null; aisle: Aisle; checked: boolean;
  /** Ce que tu as écrit toi-même, avant l'ajout des recettes. */
  base?: string | null;
  /** Part de chaque recette : la changer ou la retirer ne touche pas au reste. */
  parts?: Record<string, Amount>;
};

export const AISLES = ['Fruits et légumes', 'Frais végétal', 'Épicerie', 'Boissons', 'Pain et céréales', 'Surgelés', 'Maison', 'Autres'] as const;
export type Aisle = (typeof AISLES)[number];

const WORDS: Partial<Record<Aisle, string>> = {
  'Fruits et légumes': 'abricot,figue,papaye,aneth,laurier,romarin,ail,ananas,artichaut,asperge,aubergine,avocat,banane,basilic,betterave,blette,brocoli,carotte,celeri,cerise,champignon,chou,chou-fleur,pak choi,datte,ciboulette,citron,clementine,concombre,coriandre,courge,courgette,echalote,endive,epinard,citronnelle,fenouil,fraise,framboise,fruit,gingembre,grenade,herbes,haricots verts,kiwi,laitue,legume,mache,mandarine,mangue,melon,menthe,myrtille,navet,oignon,orange,panais,pasteque,patate,peche,persil,petits oignons,piment,poire,poireau,poivron,pomme,potimarron,potiron,radis,raisin,roquette,salade,shiitake,tomate',
  'Frais végétal': 'beurre vegetal,creme,falafel,fromage,galette vegetale,houmous,margarine,saucisse,seitan,skyr,steak,tempeh,tofu,yaourt,yahourt',
  'Épicerie': 'abricots secs,polenta,cranberries sechees,tagliatelle,ail en poudre,chapelure,fusilli,muscade,pistache,raisins secs,garam masala,ras el hanout,nori,wakame,levure maltee,puree d’amande,agar-agar,amande,beurre de cacahuete,bicarbonate,bouillon,cacahuete,cacao,cajou,cannelle,capre,chocolat,compote,concentre de tomate,confiture,conserve,cornichon,curcuma,curry,cumin,creme de coco,epice,farfalle,farine,origan,penne,piment doux,piment en flocons,puree de piment,spaghetti,thym,boulgour,feve,graine,haricot,huile,ketchup,lait de coco,lentille,levure,mais,maizena,miso,moutarde,noisette,noix,nouille,olive,paprika,pate,pates,pois,poivre,proteines de soja,puree de tomate,quinoa,riz,sauce,sel,semoule,sirop,sucre,tahini,tomates concassees,tomates pelees,tomates sechees,vinaigre',
  'Boissons': 'biere,boisson,cafe,eau,infusion,jus,kombucha,lait,limonade,sirop de menthe,the,vin',
  'Pain et céréales': 'avoine,baguette,biscotte,biscuit,brioche,cereale,flocon,granola,muesli,pain,tortilla,wrap',
  'Surgelés': 'petits pois surgeles,edamame,fraises surgelee,bananes congelee,glace,surgele,sorbet',
  'Maison': 'eponge,essuie-tout,lessive,liquide vaisselle,mouchoir,papier,sac poubelle,savon,shampoing,dentifrice',
};
const KEYWORDS = Object.entries(WORDS).flatMap(([aisle, words]) => words.split(',').map((word) => ({ word, aisle: aisle as Aisle })));

export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'").trim();

/** Rayon deviné : le premier mot reconnu décide (« huile d'olive » : épicerie), puis le plus précis (« lait de coco »). */
export function guessAisle(name: string): Aisle {
  const text = normalize(name);
  let best: { at: number; length: number; aisle: Aisle } | null = null;
  for (const { word, aisle } of KEYWORDS) {
    const at = text.search(new RegExp(`(?<![a-z])${word}(s|x)?(?![a-z])`));
    if (at < 0) continue;
    if (!best || at < best.at || (at === best.at && word.length > best.length)) best = { at, length: word.length, aisle };
  }
  return best?.aisle ?? 'Autres';
}

const UNIT = '(?:kg|g|mg|l|cl|ml|bo[iî]tes?|sachets?|paquets?|bouteilles?|pots?|bottes?|briques?|tranches?)';

/** Sépare la quantité du nom : « 200 g de tofu », « Tofu 200 g », « Oignons x3 ». */
export function parseItem(input: string): { name: string; quantity: string | null } {
  const text = input.replace(/\s+/g, ' ').trim();
  const patterns: [RegExp, number, number][] = [
    [new RegExp(`^(\\d+(?:[.,]\\d+)?\\s?${UNIT})\\s+(?:de\\s+|d['’])?(.+)$`, 'i'), 1, 2],
    [new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s?${UNIT})$`, 'i'), 2, 1],
    [/^(.+?)\s+x\s?(\d+)$/i, 2, 1],
    [/^(\d+)\s*x?\s+(.+)$/i, 1, 2],
  ];
  let name = text;
  let quantity: string | null = null;
  for (const [re, q, n] of patterns) {
    const m = text.match(re);
    if (!m) continue;
    quantity = m[q].trim();
    name = m[n].trim();
    break;
  }
  return { name: name.charAt(0).toUpperCase() + name.slice(1), quantity };
}

const KEY = 'courses.v1';
let items: CourseItem[] = readLocal<CourseItem[]>(KEY, []);
const listeners = new Set<() => void>();

function commit(next: CourseItem[]) {
  items = next;
  writeLocal(KEY, next);
  listeners.forEach((l) => l());
}

// « Oignon » et « Oignons » sont le même article.
const keyOf = (s: string) => normalize(s).replace(/([a-z]{3,})[sx](?![a-z])/g, '$1');
const same = (a: string, b: string) => keyOf(a) === keyOf(b);
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Ajoute un article. S'il est déjà dans la liste, on le remet « à acheter » au lieu de le doubler. */
export function addItem(name: string, quantity: string | null = null) {
  const existing = items.find((i) => same(i.name, name));
  if (existing) {
    commit(items.map((i) => (i === existing ? { ...i, checked: false, ...(quantity ? { quantity, base: quantity, parts: undefined } : null) } : i)));
    return;
  }
  commit([...items, { id: newId(), name, quantity, aisle: guessAisle(name), checked: false }]);
}

/** Ajoute les ingrédients d'une recette. Les quantités s'additionnent, et relancer l'ajout remplace la part de cette recette. */
export function addFromRecipe(recipeId: string, ingredients: Ingredient[]) {
  let next = items;
  // Un ingrédient cité deux fois dans la recette ne fait qu'une part.
  const wanted = new Map<string, { name: string; amounts: Amount[] }>();
  for (const { name, q, unit } of ingredients) {
    const entry = wanted.get(keyOf(name)) ?? { name, amounts: [] };
    entry.amounts.push({ q, unit });
    wanted.set(keyOf(name), entry);
  }
  for (const { name, amounts } of wanted.values()) {
    const part = amounts.length > 1 && amounts.every((a) => a.unit === amounts[0].unit)
      ? { q: amounts.reduce((sum, a) => sum + (a.q ?? 0), 0), unit: amounts[0].unit }
      : amounts[0];
    const existing = next.find((i) => same(i.name, name));
    if (!existing) {
      next = [...next, { id: newId(), name, aisle: guessAisle(name), checked: false, base: null, parts: { [recipeId]: part }, quantity: sumForShopping([part]) }];
      continue;
    }
    // Un article déjà coché est acheté : on repart de zéro au lieu d'additionner.
    const base = existing.checked ? null : existing.parts ? (existing.base ?? null) : existing.quantity;
    const parts = { ...(existing.checked ? null : existing.parts), [recipeId]: part };
    next = next.map((i) => (i === existing ? { ...i, checked: false, base, parts, quantity: total(base, parts) } : i));
  }
  commit(next);
}

function total(base: string | null, parts: Record<string, Amount>) {
  const mine = base ? readQuantity(base) : [];
  const sum = sumForShopping([...(mine ?? []), ...Object.values(parts)]);
  return mine ? sum : [base, sum].filter(Boolean).join(' + ');
}

/** Où en est un ingrédient de cette recette dans la liste : pas dedans, bonne quantité (ou déjà pris), quantité à changer. */
export function recipeItemState(list: CourseItem[], recipeId: string, { name, q }: Ingredient): 'absent' | 'a-jour' | 'a-changer' {
  const item = list.find((i) => same(i.name, name));
  const part = item?.parts?.[recipeId];
  if (!item || !part) return 'absent';
  return item.checked || Math.abs((part.q ?? 0) - (q ?? 0)) < 0.01 ? 'a-jour' : 'a-changer';
}

export function toggleItem(id: string) {
  commit(items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  if (!items.find((i) => i.id === id)?.checked) return;
  markActive();
  // Une vraie liste, pas un seul article coché.
  if (items.length >= 3 && remaining(items) === 0) listFinished();
}
export const removeItem = (id: string) => commit(items.filter((i) => i.id !== id));
export const clearChecked = () => commit(items.filter((i) => !i.checked));
export const remaining = (list: CourseItem[]) => list.filter((i) => !i.checked).length;
export const hasItem = (list: CourseItem[], name: string) => list.some((i) => !i.checked && same(i.name, name));

export function useCourses() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => items,
  );
}
