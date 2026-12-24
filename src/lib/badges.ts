import type { MedalId } from '@/components/Medal';
import { bestStreakOf, streakOf, useHabits } from './habits';
import { uniqueByProduct, useScans } from './scans';

type Stats = { products: number; vegan: number; streak: number; bestStreak: number; played: number; right: number; lists: number };
type Badge = { id: MedalId; title: string; how: string; done: string; goal: number; value: (s: Stats) => number; best?: (s: Stats) => number };

const BADGES: Badge[] = [
  { id: 'scan1', title: 'Premier scan', how: 'Vérifie un produit', done: 'Ton premier produit est vérifié.', goal: 1, value: (s) => s.products },
  { id: 'quiz1', title: 'Curieux', how: 'Réponds à un défi', done: 'Tu as relevé ton premier défi.', goal: 1, value: (s) => s.played },
  { id: 'liste1', title: 'Panier plein', how: 'Coche toute une liste', done: 'Toute ta liste est dans le panier.', goal: 1, value: (s) => s.lists },
  { id: 'serie3', title: 'Bien lancé', how: '3 jours actifs de suite', done: '3 jours actifs de suite. La bonne habitude est là.', goal: 3, value: (s) => s.streak, best: (s) => s.bestStreak },
  { id: 'vegan10', title: 'Œil vert', how: 'Trouve 10 produits vegan', done: 'Tu as trouvé 10 produits vegan.', goal: 10, value: (s) => s.vegan },
  { id: 'quiz10', title: 'Incollable', how: '10 bonnes réponses', done: '10 bonnes réponses au défi du jour.', goal: 10, value: (s) => s.right },
  { id: 'serie7', title: 'Belle semaine', how: '7 jours actifs de suite', done: '7 jours actifs de suite. Une semaine entière.', goal: 7, value: (s) => s.streak, best: (s) => s.bestStreak },
  { id: 'scan50', title: 'Détective', how: 'Vérifie 50 produits', done: '50 produits vérifiés. Plus rien ne t’échappe.', goal: 50, value: (s) => s.products },
  { id: 'serie30', title: 'Légende', how: '30 jours actifs de suite', done: '30 jours actifs de suite. Respect.', goal: 30, value: (s) => s.streak, best: (s) => s.bestStreak },
];

export function useBadges() {
  const h = useHabits();
  const products = uniqueByProduct(useScans());
  const stats: Stats = {
    products: products.length, vegan: products.filter((s) => s.verdict === 'vegan').length,
    streak: streakOf(h.days), bestStreak: bestStreakOf(h.days), played: h.quizPlayed, right: h.quizRight, lists: h.listsDone,
  };
  return BADGES.map((b) => {
    const value = Math.min(b.goal, b.value(stats));
    // Un badge gagné reste gagné, même si la série s'arrête ensuite.
    return { ...b, value, earned: !!h.badges[b.id], reached: (b.best ?? b.value)(stats) >= b.goal };
  });
}
export type BadgeState = ReturnType<typeof useBadges>[number];

/** La dernière médaille ouverte ; le même jour, la plus difficile. */
export const lastWon = (won: Record<string, string>): MedalId | undefined =>
  BADGES.filter((b) => won[b.id]).reduce<Badge | undefined>((a, b) => (!a || won[b.id] >= won[a.id] ? b : a), undefined)?.id;
