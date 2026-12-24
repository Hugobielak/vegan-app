import { useSyncExternalStore } from 'react';
import { listFinished, markActive } from './habits';
import { readLocal, writeLocal } from './storage';

/**
 * Liste de courses, gardée sur le téléphone : elle marche sans réseau, au fond du magasin.
 * La synchronisation avec la table `shopping_items` viendra avec le menu de la semaine et la sauvegarde du compte.
 */
export type CourseItem = { id: string; name: string; quantity: string | null; aisle: Aisle; checked: boolean };

export const AISLES = ['Fruits et légumes', 'Frais végétal', 'Épicerie', 'Boissons', 'Pain et céréales', 'Surgelés', 'Maison', 'Autres'] as const;
export type Aisle = (typeof AISLES)[number];

const WORDS: Partial<Record<Aisle, string>> = {
  'Fruits et légumes': 'ail,ananas,artichaut,asperge,aubergine,avocat,banane,basilic,betterave,blette,brocoli,carotte,celeri,cerise,champignon,chou,ciboulette,citron,clementine,concombre,coriandre,courge,courgette,echalote,endive,epinard,fenouil,fraise,framboise,fruit,gingembre,haricots verts,kiwi,laitue,legume,mache,mandarine,mangue,melon,menthe,myrtille,navet,oignon,orange,panais,pasteque,patate,peche,persil,poire,poireau,poivron,pomme,potimarron,potiron,radis,raisin,roquette,salade,tomate',
  'Frais végétal': 'beurre vegetal,creme,falafel,fromage,galette vegetale,houmous,margarine,saucisse,seitan,skyr,steak,tempeh,tofu,yaourt,yahourt',
  'Épicerie': 'amande,beurre de cacahuete,bicarbonate,bouillon,cacahuete,cacao,cajou,chocolat,compote,confiture,conserve,cornichon,curcuma,curry,cumin,creme de coco,epice,farine,feve,graine,haricot,huile,ketchup,lait de coco,lentille,levure,mais,maizena,miso,moutarde,noisette,noix,nouille,olive,paprika,pate,pates,pois,poivre,proteines de soja,puree de tomate,quinoa,riz,sauce,sel,semoule,sirop,sucre,tahini,tomates pelees,tomates sechees,vinaigre',
  'Boissons': 'biere,boisson,cafe,eau,infusion,jus,kombucha,lait,limonade,sirop de menthe,the,vin',
  'Pain et céréales': 'avoine,baguette,biscotte,biscuit,brioche,cereale,flocon,granola,muesli,pain,tortilla,wrap',
  'Surgelés': 'glace,surgele,sorbet',
  'Maison': 'eponge,essuie-tout,lessive,liquide vaisselle,mouchoir,papier,sac poubelle,savon,shampoing,dentifrice',
};
const KEYWORDS = Object.entries(WORDS).flatMap(([aisle, words]) => words.split(',').map((word) => ({ word, aisle: aisle as Aisle })));

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'").trim();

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

const same = (a: string, b: string) => normalize(a) === normalize(b);

/** Ajoute un article. S'il est déjà dans la liste, on le remet « à acheter » au lieu de le doubler. */
export function addItem(name: string, quantity: string | null = null) {
  const existing = items.find((i) => same(i.name, name));
  if (existing) {
    commit(items.map((i) => (i === existing ? { ...i, checked: false, quantity: quantity ?? i.quantity } : i)));
    return;
  }
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  commit([...items, { id, name, quantity, aisle: guessAisle(name), checked: false }]);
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
