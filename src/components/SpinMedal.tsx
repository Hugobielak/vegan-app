import { useEffect } from 'react';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Medal, type MedalId } from '@/components/Medal';

/** Le temps que la fenêtre finisse de monter, puis celui du demi-tour. */
const LANDED = 400;
const TURN = 900;
/** Le moment où l'or apparaît : la médaille est de profil. */
export const GOLD_AT = LANDED + TURN / 2;

/**
 * Une médaille qu'on fait tourner au doigt, comme une vraie pièce. Elle se remet toujours de face.
 * Avec `reveal`, elle arrive côté argile, attend que la fenêtre soit posée, puis fait un seul demi-tour vers l'or.
 */
export function SpinMedal({ id, won, size, reveal = false }: { id: MedalId; won: boolean; size: number; reveal?: boolean }) {
  const reduced = useReducedMotion();
  const turning = reveal && !reduced;
  const angle = useSharedValue(turning ? -180 : 0);
  const start = useSharedValue(0);
  const here = useSharedValue(turning ? 0 : 1);

  useEffect(() => {
    if (!turning) return;
    here.set(withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }));
    angle.set(withDelay(LANDED, withTiming(0, { duration: TURN, easing: Easing.inOut(Easing.cubic) })));
  }, [angle, here, turning]);

  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      start.set(angle.get());
    },
    onUpdate: (e) => {
      'worklet';
      angle.set(start.get() + e.translationX * 0.9);
    },
    onDeactivate: (e) => {
      'worklet';
      const landing = Math.round((angle.get() + e.velocityX * 0.35) / 360) * 360;
      angle.set(withSpring(landing, { velocity: e.velocityX * 0.9, damping: 22, stiffness: 46, mass: 1 }));
    },
  });
  const side = (deg: number) => {
    'worklet';
    return Math.cos((deg * Math.PI) / 180);
  };
  // De profil, la médaille s'approche un peu : le demi-tour a du volume.
  const turn = useAnimatedStyle(() => ({ opacity: here.get(), transform: [{ perspective: 900 }, { rotateY: `${angle.get()}deg` }, { scale: 0.86 + 0.14 * here.get() + 0.06 * (1 - Math.abs(side(angle.get()))) }] }));
  const front = useAnimatedStyle(() => ({ opacity: side(angle.get()) >= 0 ? 1 : 0 }));
  const back = useAnimatedStyle(() => ({ opacity: side(angle.get()) < 0 ? 1 : 0 }));
  return (
    <GestureHandlerRootView style={{ width: size, height: size }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ width: size, height: size }, turn]}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, front]}><Medal id={id} won={won} size={size} /></Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', transform: [{ scaleX: -1 }] }, back]}><Medal id={id} won={false} size={size} /></Animated.View>
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}
