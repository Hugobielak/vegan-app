import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { AppText } from '@/components/ui';
import type { AnalyzedIngredient, IngredientStatus } from '@/lib/verdict';
import { colors } from '@/theme/theme';

const INK: Record<IngredientStatus, string> = { ok: colors.green, note: colors.green, doute: colors.lavInk, vegetarien: colors.butterInk, non: colors.roseInk };
const STEP = 55;

/** Tous les ingrédients passés au crible : une barre par ingrédient, qui prend sa couleur l'une après l'autre. */
export function Sieve({ ingredients, play }: { ingredients: AnalyzedIngredient[]; play: boolean }) {
  const n = ingredients.length;
  const count = (...s: IngredientStatus[]) => ingredients.filter((i) => s.includes(i.status)).length;
  const legend = [
    { n: count('ok', 'note'), text: 'sans souci', color: colors.green },
    { n: count('doute'), text: 'à vérifier', color: colors.lavInk },
    { n: count('vegetarien', 'non'), text: 'd’origine animale', color: count('non') ? colors.roseInk : colors.butterInk },
  ].filter((l) => l.n > 0);
  return (
    <View accessible accessibilityLabel={legend.map((l) => `${l.n} ${l.text}`).join(', ')} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: n > 20 ? 2 : 4, height: 46, alignItems: 'center' }}>
        {ingredients.map((i, k) => <Bar key={k} color={INK[i.status]} loud={i.status !== 'ok' && i.status !== 'note'} delay={Math.min(k * STEP, k * (900 / n))} play={play} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
        {legend.map((l) => <AppText key={l.text} variant="label" style={{ color: l.color }}>{l.n} {l.text}</AppText>)}
      </View>
    </View>
  );
}

function Bar({ color, loud, delay, play }: { color: string; loud: boolean; delay: number; play: boolean }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (play) t.set(reduced ? 1 : withDelay(delay + 200, withSpring(1, { damping: 11, stiffness: 210, mass: 0.7 })));
  }, [delay, play, reduced, t]);
  // Celles qui posent question dépassent : on les voit avant de lire.
  const style = useAnimatedStyle(() => ({ height: 14 + t.get() * (loud ? 32 : 14), backgroundColor: interpolateColor(Math.min(1, t.get()), [0, 1], [colors.line, color]) }));
  return <Animated.View style={[{ flex: 1, maxWidth: 24, borderRadius: 7 }, style]} />;
}
