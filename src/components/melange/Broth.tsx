import { useEffect } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { FOODS, PALE, type FoodId } from '@/components/Food3D';
import { colors } from '@/theme/theme';
import { ARM } from './layers';
import { Relief } from './Relief';
import { BOWL, ramp, sinkAt, type Clock, type Stage } from './stage';

type Props = { stage: Stage; clock: Clock; foods: FoodId[]; blend: string };

/**
 * Le liquide : une couleur de fond, un bras de couleur par aliment qui tourne avec le courant,
 * puis le relief 3D (ombres et reflets) par-dessus.
 */
export function Broth({ stage, clock, foods, blend }: Props) {
  const { rx, ry, cx, cy } = stage;
  const side = rx * 2;
  const n = foods.length;
  // Avant le mélange, le bouillon prend un quart de la couleur des aliments ; à la fin, il l'a entièrement.
  const calm = useSharedValue<string>(colors.butter);
  useEffect(() => {
    calm.set(withTiming(interpolateColor(0.25, [0, 1], [colors.butter, blend]) as string, { duration: 600 }));
  }, [blend, calm]);
  const base = useAnimatedStyle(() => {
    const done = clock.mix.get() > 0 ? ramp(clock.mix.get(), 1.1, 2.4) : 0;
    return { backgroundColor: interpolateColor(done, [0, 1], [calm.get(), blend]) };
  }, [blend]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${-clock.phase.get()}rad` }] }));
  const [x0, y0, x1, y1] = BOWL.liquid;
  const box = { position: 'absolute', left: stage.left + x0 * stage.width, top: y0 * stage.height, width: (x1 - x0) * stage.width, height: (y1 - y0) * stage.height } as const;
  const calmly = useAnimatedStyle(() => ({ opacity: 1 - clock.whirl.get() }));
  const wildly = useAnimatedStyle(() => ({ opacity: clock.whirl.get() }));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: cx - rx, top: cy - rx, width: side, height: side, transform: [{ scaleY: ry / rx }] }}>
        <Animated.View style={[{ flex: 1, borderRadius: rx, overflow: 'hidden' }, base]}>
          <Animated.View style={[{ flex: 1 }, spin]}>
            {foods.map((id, i) => <Arm key={id} id={id} index={i} count={n} clock={clock} />)}
          </Animated.View>
        </Animated.View>
      </View>
      <Animated.View style={[box, calmly]}><Relief kind="calme" width={box.width} height={box.height} angle={clock.phase} /></Animated.View>
      <Animated.View style={[box, wildly]}><Relief kind="tourbillon" width={box.width} height={box.height} angle={clock.phase} /></Animated.View>
    </View>
  );
}

/** Traînée de couleur laissée par un aliment. Elle se marque quand il est avalé, puis se fond dans le mélange. */
function Arm({ id, index, count, clock }: { id: FoodId; index: number; count: number; clock: Clock }) {
  const strength = PALE.includes(id) ? 0.5 : 1;
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const melted = mix > 0 ? ramp(mix, sinkAt(index, count) - 0.35, sinkAt(index, count) + 0.35) : 0;
    const gone = mix > 0 ? ramp(mix, 2.1, 2.9) : 0;
    return { opacity: strength * (0.5 + melted * 0.5) * (1 - gone * 0.75), transform: [{ rotate: withTiming(`${(index / count) * 360}deg`, { duration: 700 }) }] };
  }, [index, count, strength]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={ARM} tintColor={FOODS[id].tint} style={{ flex: 1 }} contentFit="fill" transition={500} accessible={false} />
    </Animated.View>
  );
}

