import { useEffect } from 'react';
import { Heart } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { PressableScale } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { toggleSaved } from '@/lib/recipes';
import { colors, springs } from '@/theme/theme';

const SPARKS = Array.from({ length: 7 }, (_, i) => (i / 7) * Math.PI * 2);

function Spark({ angle, burst, size, index }: { angle: number; burst: SharedValue<number>; size: number; index: number }) {
  const style = useAnimatedStyle(() => {
    const k = burst.get();
    return {
      opacity: k === 0 || k === 1 ? 0 : 1 - k * k,
      transform: [{ translateX: Math.cos(angle) * size * 0.85 * k }, { translateY: Math.sin(angle) * size * 0.85 * k }, { scale: 1.2 - k * 0.8 }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: index % 2 ? colors.roseInk : colors.green }, style]} />;
}

/** Cœur « garder dans le carnet » : il se remplit et éclate en petites étincelles. */
export function HeartButton({ id, title, saved, size = 44 }: { id: string; title: string; saved: boolean; size?: number }) {
  const reduced = useReducedMotion();
  const fill = useSharedValue(saved ? 1 : 0);
  const pop = useSharedValue(1);
  const burst = useSharedValue(0);
  useEffect(() => {
    fill.set(withSpring(saved ? 1 : 0, springs.pop));
  }, [fill, saved]);
  const full = useAnimatedStyle(() => ({ opacity: Math.min(1, fill.get() * 2), transform: [{ scale: Math.max(0, fill.get()) }] }));
  const whole = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const icon = Math.round(size * 0.48);

  return (
    <PressableScale haptic={false} hitSlop={6} scaleTo={0.88} aria-pressed={saved} accessibilityLabel={saved ? `Retirer ${title} du carnet` : `Garder ${title} dans le carnet`}
      onPress={() => {
        if (saved) haptics.select();
        else {
          haptics.success();
          if (!reduced) {
            burst.set(0);
            burst.set(withTiming(1, { duration: 520 }));
            pop.set(withSequence(withTiming(1.25, { duration: 110 }), withSpring(1, springs.pop)));
          }
        }
        toggleSaved(id);
      }}
      style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: colors.bar, alignItems: 'center', justifyContent: 'center' }}>
      {SPARKS.map((a, i) => <Spark key={i} angle={a} burst={burst} size={size} index={i} />)}
      <Animated.View style={whole}>
        <Heart size={icon} color={colors.roseInk} strokeWidth={2.4} />
        <Animated.View style={[{ position: 'absolute' }, full]}>
          <Heart size={icon} color={colors.roseInk} fill={colors.roseInk} strokeWidth={2.4} />
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}
