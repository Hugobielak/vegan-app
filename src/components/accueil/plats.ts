import { CATALOGUE } from '@/data/catalogue';
import { avoidablesIn, isDinner } from '@/lib/gouts';
import { normalize } from '@/lib/courses';
import type { Plat } from './scenes';

/** Familles de plats : la première qui correspond au titre gagne. Elles servent à varier la semaine montrée. */
const FAMILLES: [string, RegExp][] = [
  ['soupe', /veloute|soupe|borsch|bouillon|minestrone|pot-au-feu/],
  ['nouilles', /nouille|wok|ramen|saute|pak choi/],
  ['pates', /penne|spaghetti|pates|farfalle|fusilli|tagliatelle|lasagne|bolo/],
  ['curry', /curry|dal\b|korma|tajine|chili|tikka|aloo/],
  ['burger', /burger|pizza|tacos|burrito|wrap|falafel/],
  ['bowl', /bowl|\bbol\b|salade/],
];

/** Les dîners que l'accueil peut proposer. */
export const PLATS: Plat[] = CATALOGUE.filter(isDinner).map((r) => {
  const titre = normalize(r.title);
  return {
    id: r.id, t: r.title, m: r.minutes ?? 60, p: r.price ?? 0, r: avoidablesIn(r),
    c: FAMILLES.find(([, mots]) => mots.test(titre))?.[0] ?? 'autre',
  };
});
export const REGIMES = CATALOGUE.map(avoidablesIn);
