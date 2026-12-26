import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Medal, type MedalId } from '@/components/Medal';

/** Une médaille qu'on fait tourner au doigt, comme une vraie pièce. Elle se remet toujours de face. */
export function SpinMedal({ id, won, size }: { id: MedalId; won: boolean; size: number }) {
  const angle = useSharedValue(0);
  const start = useSharedValue(0);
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
  const turn = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${angle.get()}deg` }] }));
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
