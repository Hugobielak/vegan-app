import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText } from '@/components/ui';
import { Seal } from '@/components/Object3D';
import type { ScanVerdict } from '@/lib/database.types';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme/theme';

const FLOOD: Record<ScanVerdict, string> = { vegan: colors.green, non_vegan: colors.roseInk, vegetarien: colors.butterInk, inconnu: colors.lavInk };
const SLAM = 260;
const LEAVE = 1080;
/** Moment où le sceau est posé sur la photo et où la fiche prend le relais. */
export const BURST_MS = LEAVE + 460;

type Props = { verdict: ScanVerdict; title: string; from: { x: number; y: number }; to: { x: number; y: number; size: number }; onDone: () => void };

/**
 * Le verdict d'un nouveau scan envahit l'écran : la couleur part du podium, le sceau s'écrase au centre,
 * puis il file se poser sur la photo du produit.
 */
export function VerdictBurst({ verdict, title, from, to, onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const flood = useSharedValue(0);
  const slam = useSharedValue(0);
  const leave = useSharedValue(0);
  const big = Math.min(300, width * 0.74);
  const center = { x: width / 2, y: height * 0.4 };
  const reach = Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y));

  useEffect(() => {
    flood.set(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    slam.set(withDelay(SLAM, withTiming(1, { duration: 240, easing: Easing.in(Easing.cubic) })));
    leave.set(withDelay(LEAVE, withTiming(1, { duration: BURST_MS - LEAVE, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) scheduleOnRN(onDone);
    })));
    const hit = setTimeout(verdict === 'vegan' ? haptics.success : haptics.warning, SLAM + 240);
    return () => clearTimeout(hit);
    // Joué une seule fois, à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disc = useAnimatedStyle(() => ({ opacity: 1 - leave.get(), transform: [{ scale: flood.get() }] }));
  const seal = useAnimatedStyle(() => {
    const k = leave.get();
    return {
      opacity: Math.min(1, slam.get() * 4),
      transform: [
        { translateX: (to.x - center.x) * k },
        { translateY: (to.y - center.y) * k - Math.sin(k * Math.PI) * 50 },
        { scale: interpolate(slam.get(), [0, 1], [2.4, 1]) * interpolate(k, [0, 1], [1, to.size / big]) },
        { rotate: `${-34 + slam.get() * 24}deg` },
      ],
    };
  });
  // L'onde du choc, au moment où le sceau touche.
  const ring = useAnimatedStyle(() => {
    const k = interpolate(slam.get(), [0.98, 1], [0, 1], 'clamp') * interpolate(flood.get(), [0, 1], [0, 1]);
    return { opacity: k * (1 - leave.get()) * 0.22, transform: [{ scale: 1 + leave.get() * 1.4 }] };
  });
  const words = useAnimatedStyle(() => ({ opacity: interpolate(slam.get(), [0.9, 1], [0, 1], 'clamp') * interpolate(leave.get(), [0, 0.35], [1, 0], 'clamp') }));

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Animated.View style={[{ position: 'absolute', left: from.x - reach, top: from.y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: FLOOD[verdict] }, disc]} />
      <Animated.View style={[{ position: 'absolute', left: center.x - big * 0.68, top: center.y - big * 0.68, width: big * 1.36, height: big * 1.36, borderRadius: big, backgroundColor: colors.white }, ring]} />
      <Animated.View style={[{ position: 'absolute', left: 24, right: 24, top: center.y + big * 0.62 }, words]}>
        <AppText variant="display" adjustsFontSizeToFit numberOfLines={2} style={{ fontSize: 50, lineHeight: 54, textAlign: 'center', color: colors.white }}>{title}</AppText>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: center.x - big / 2, top: center.y - big / 2 }, seal]}><Seal verdict={verdict} size={big} /></Animated.View>
    </View>
  );
}
