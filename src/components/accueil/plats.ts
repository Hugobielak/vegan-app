import { CATALOGUE } from '@/data/catalogue';
import { avoidablesIn, isDinner } from '@/lib/gouts';
import type { Plat } from './scenes';

/** Les dîners que l'accueil peut proposer. */
export const PLATS: Plat[] = CATALOGUE.filter(isDinner).map((r) => ({
  id: r.id, t: r.title, m: r.minutes ?? 60, p: r.price ?? 0, g: r.protein ?? 0, x: avoidablesIn(r),
}));
