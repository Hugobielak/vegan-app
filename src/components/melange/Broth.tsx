import { useEffect } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { FOODS, type FoodId } from '@/components/Food3D';
import { colors } from '@/theme/theme';
import { ARM, CALM, WHIRL } from './layers';
import { BOWL, ramp, sinkAt, type Clock, type Stage } from './stage';

const THIRD = (Math.PI * 2) / 3;
type Props = { stage: Stage; clock: Clock; foods: FoodId[]; blend: string };

/**
 * Le liquide : une couleur de fond, un bras de couleur par aliment qui tourne avec le courant,
 * puis le relief 3D (ombres et reflets) par-dessus. Le relief passe d'une image à l'autre en fondu, donc il reste fluide à toute vitesse.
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
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: cx - rx, top: cy - rx, width: side, height: side, transform: [{ scaleY: ry / rx }] }}>
        <Animated.View style={[{ flex: 1, borderRadius: rx, overflow: 'hidden' }, base]}>
          <Animated.View style={[{ flex: 1 }, spin]}>
            {foods.map((id, i) => <Arm key={id} id={id} index={i} count={n} clock={clock} />)}
          </Animated.View>
        </Animated.View>
      </View>
      <Relief frames={CALM} box={BOWL.calm.box} stage={stage} clock={clock} vortex={false} />
      <Relief frames={WHIRL} box={BOWL.whirl.box} stage={stage} clock={clock} vortex />
    </View>
  );
}

/** Traînée de couleur laissée par un aliment. Elle se marque quand il est avalé, puis se fond dans le mélange. */
function Arm({ id, index, count, clock }: { id: FoodId; index: number; count: number; clock: Clock }) {
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const melted = mix > 0 ? ramp(mix, sinkAt(index, count) - 0.35, sinkAt(index, count) + 0.35) : 0;
    const gone = mix > 0 ? ramp(mix, 2.1, 2.9) : 0;
    return { opacity: (0.5 + melted * 0.5) * (1 - gone * 0.75), transform: [{ rotate: withTiming(`${(index / count) * 360}deg`, { duration: 700 }) }] };
  }, [index, count]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={ARM} tintColor={FOODS[id].tint} style={{ flex: 1 }} contentFit="fill" transition={500} accessible={false} />
    </Animated.View>
  );
}

function Relief({ frames, box, stage, clock, vortex }: { frames: ImageSource[]; box: readonly [number, number, number, number]; stage: Stage; clock: Clock; vortex: boolean }) {
  const total = frames.length;
  const at = useDerivedValue(() => {
    const turn = (clock.phase.get() / THIRD) % 1;
    return turn * total;
  });
  const all = useAnimatedStyle(() => ({ opacity: vortex ? clock.whirl.get() : 1 - clock.whirl.get() }));
  return (
    <Animated.View style={[{ position: 'absolute', left: stage.left + box[0] * stage.width, top: box[1] * stage.height, width: (box[2] - box[0]) * stage.width, height: (box[3] - box[1]) * stage.height }, all]}>
      {frames.map((f, i) => <Frame key={i} source={f} index={i} total={total} at={at} />)}
    </Animated.View>
  );
}

function Frame({ source, index, total, at }: { source: ImageSource; index: number; total: number; at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const d = Math.abs(at.get() - index);
    const near = Math.min(d, total - d);
    return { opacity: Math.max(0, 1 - near) };
  });
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Image source={source} style={{ flex: 1 }} contentFit="fill" accessible={false} /></Animated.View>;
}
