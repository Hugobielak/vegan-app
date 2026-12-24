import { useEffect } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing, Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { Object3D } from '@/components/Object3D';
import { FOODS, type FoodId } from '@/components/Food3D';

const GAP = 150;

/** Le sac de courses : les aliments y tombent un par un, et il encaisse chaque arrivée. */
export function BagDrop({ foods, size }: { foods: FoodId[]; size: number }) {
  const reduced = useReducedMotion();
  const shown = reduced ? [] : foods.slice(0, 7);
  const count = shown.length;
  const bump = useSharedValue(0);
  useEffect(() => {
    if (count) bump.set(withDelay(660, withRepeat(withSequence(withTiming(1, { duration: 60 }), withTiming(0, { duration: GAP - 60 })), count)));
  }, [bump, count]);
  const bag = useAnimatedStyle(() => ({ transformOrigin: 'bottom', transform: [{ scaleY: 1 - bump.get() * 0.06 }, { scaleX: 1 + bump.get() * 0.04 }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={bag}><Object3D name="courses" size={size} /></Animated.View>
      {shown.map((f, i) => <Dropped key={f} food={f} index={i} size={size} />)}
    </View>
  );
}

function Dropped({ food, index, size }: { food: FoodId; index: number; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(180 + index * GAP, withTiming(1, { duration: 500, easing: Easing.in(Easing.quad) })));
  }, [index, t]);
  const w = size * 0.34;
  const side = index % 2 ? 1 : -1;
  const style = useAnimatedStyle(() => {
    const k = t.get();
    return {
      opacity: interpolate(k, [0, 0.1, 0.86, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: side * size * 0.32 * (1 - k) },
        { translateY: interpolate(k, [0, 1], [-size * 1.05, size * 0.12]) },
        { rotate: `${side * 170 * (1 - k)}deg` },
        { scale: interpolate(k, [0, 0.8, 1], [1, 1, 0.7]) },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size * 0.46 - w / 2, top: 0 }, style]}><Image source={FOODS[food].awake} style={{ width: w, height: w }} contentFit="contain" accessible={false} /></Animated.View>;
}
