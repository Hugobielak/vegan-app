import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { colors } from '@/theme/theme';

const PALETTE = [colors.green, colors.laser, colors.butterInk, colors.lavInk, colors.white, colors.roseInk];
// Trajectoires fixes, réparties en éventail : même rendu à chaque fois, sans hasard pendant le rendu.
const PIECES = Array.from({ length: 26 }, (_, i) => {
  const spread = ((i * 47) % 100) / 100;
  const power = 0.6 + ((i * 31) % 50) / 100;
  const angle = -Math.PI * (0.12 + 0.76 * spread);
  return { dx: Math.cos(angle) * 230 * power, up: Math.sin(angle) * 190 * power, turn: 260 + ((i * 83) % 420), w: 7 + (i % 3) * 2, h: 11 + (i % 2) * 4, color: PALETTE[i % PALETTE.length] };
});

function Piece({ p, t, fall }: { p: (typeof PIECES)[number]; t: SharedValue<number>; fall: number }) {
  const style = useAnimatedStyle(() => {
    const k = t.get();
    return {
      opacity: k === 0 ? 0 : k < 0.7 ? 1 : (1 - k) / 0.3,
      transform: [
        { translateX: p.dx * (1 - (1 - k) * (1 - k)) },
        { translateY: p.up * 2 * k + fall * k * k },
        { rotate: `${p.turn * k}deg` },
        { rotateX: `${p.turn * 1.6 * k}deg` },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: p.w, height: p.h, borderRadius: 3, backgroundColor: p.color }, style]} />;
}

/** Une salve de confettis, tirée au montage depuis le centre du parent. `fall` plus petit : ils disparaissent avant de retomber sur le texte. */
export function Confetti({ delay = 0, fall = 420 }: { delay?: number; fall?: number }) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) t.set(withDelay(delay, withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad) })));
  }, [delay, reduced, t]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      {PIECES.map((p, i) => <Piece key={i} p={p} t={t} fall={fall} />)}
    </View>
  );
}
