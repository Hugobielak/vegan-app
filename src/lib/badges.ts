import { Award, Flame, Leaf, ScanBarcode, Search, ShoppingCart, Sparkles, Trophy, Zap, type LucideIcon } from 'lucide-react-native';
import type { Tone } from '@/theme/theme';
import { streakOf, useHabits } from './habits';
import { uniqueByProduct, useScans } from './scans';

type Stats = { products: number; vegan: number; streak: number; played: number; right: number; lists: number };
type Badge = { id: string; title: string; how: string; icon: LucideIcon; tone: Tone; goal: number; value: (s: Stats) => number };

const BADGES: Badge[] = [
  { id: 'scan1', title: 'Premier scan', how: 'Vérifie un produit', icon: ScanBarcode, tone: 'butter', goal: 1, value: (s) => s.products },
  { id: 'quiz1', title: 'Curieux', how: 'Réponds à un défi', icon: Sparkles, tone: 'lav', goal: 1, value: (s) => s.played },
  { id: 'liste1', title: 'Panier plein', how: 'Coche toute une liste', icon: ShoppingCart, tone: 'matcha', goal: 1, value: (s) => s.lists },
  { id: 'serie3', title: 'Bien lancé', how: '3 jours actifs de suite', icon: Zap, tone: 'rose', goal: 3, value: (s) => s.streak },
  { id: 'vegan10', title: 'Œil vert', how: 'Trouve 10 produits vegan', icon: Leaf, tone: 'matcha', goal: 10, value: (s) => s.vegan },
  { id: 'quiz10', title: 'Incollable', how: '10 bonnes réponses', icon: Award, tone: 'lav', goal: 10, value: (s) => s.right },
  { id: 'serie7', title: 'Belle semaine', how: '7 jours actifs de suite', icon: Flame, tone: 'rose', goal: 7, value: (s) => s.streak },
  { id: 'scan50', title: 'Détective', how: 'Vérifie 50 produits', icon: Search, tone: 'butter', goal: 50, value: (s) => s.products },
  { id: 'serie30', title: 'Légende', how: '30 jours actifs de suite', icon: Trophy, tone: 'butter', goal: 30, value: (s) => s.streak },
];

export function useBadges() {
  const h = useHabits();
  const products = uniqueByProduct(useScans());
  const stats: Stats = {
    products: products.length, vegan: products.filter((s) => s.verdict === 'vegan').length,
    streak: streakOf(h.days), played: h.quizPlayed, right: h.quizRight, lists: h.listsDone,
  };
  return BADGES.map((b) => {
    const value = Math.min(b.goal, b.value(stats));
    // Un badge gagné reste gagné, même si la série s'arrête ensuite.
    return { ...b, value, earned: !!h.badges[b.id], reached: value >= b.goal };
  });
}
export type BadgeState = ReturnType<typeof useBadges>[number];
