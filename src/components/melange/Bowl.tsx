import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { FoodId } from '@/components/Food3D';
import { Broth } from './Broth';
import { CUBE, CUBE_LIGHT, RIM, SPOON } from './layers';
import { BOWL, MIX, ramp, sinkAt, type Clock, type Stage } from './stage';

/** Ce qui vit dans la marmite : le liquide, les aliments (en enfants), la cuillère, puis le bord avant par-dessus. La marmite, elle, ne bouge pas. */
export function Bowl({ stage, clock, foods, blend, stirring, children }: { stage: Stage; clock: Clock; foods: FoodId[]; blend: string; stirring: boolean; children: ReactNode }) {
  const [x0, y0, x1, y1] = BOWL.rim;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Broth stage={stage} clock={clock} foods={foods} blend={blend} />
      <View style={StyleSheet.absoluteFill}>
        {children}
        {stirring ? <Spoon stage={stage} clock={clock} /> : null}
      </View>
      <Image source={RIM} contentFit="fill" accessible={false}
        style={{ position: 'absolute', left: stage.left + x0 * stage.width, top: y0 * stage.height, width: (x1 - x0) * stage.width, height: (y1 - y0) * stage.height }} />
    </View>
  );
}

/** La cuillère entre dans le liquide, mène le courant, puis ressort. */
function Spoon({ stage, clock }: { stage: Stage; clock: Clock }) {
  const [x0, y0, x1, y1] = BOWL.spoon;
  const w = (x1 - x0) * stage.width;
  const h = (y1 - y0) * stage.height;
  // Point de contact avec le liquide, dans l'image.
  const foot = { x: (BOWL.x - x0) * stage.width, y: (BOWL.y - y0) * stage.height };
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const here = ramp(mix, MIX.spoon, MIX.spoon + 0.5) * (1 - ramp(mix, MIX.calm - 0.1, MIX.calm + 0.4));
    const a = clock.phase.get() * 1 + 0.6;
    const r = 0.56;
    return {
      opacity: Math.min(1, here * 2.5),
      zIndex: 20 - Math.round(Math.sin(a) * r * 12),
      transformOrigin: [foot.x, foot.y, 0],
      transform: [
        { translateX: stage.cx + Math.cos(a) * stage.rx * r - foot.x },
        { translateY: stage.cy - Math.sin(a) * stage.ry * r - foot.y - (1 - here) * stage.rx * 1.2 },
        { rotate: `${Math.cos(a) * 9 - 6}deg` },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, style]}><Image source={SPOON} style={{ flex: 1 }} contentFit="fill" accessible={false} /></Animated.View>;
}

const BITS = [[0.34, 0.3, 1], [0.58, 2.4, 0.82], [0.76, 4.5, 0.92]] as const;

/** Une fois avalé, chaque aliment revient en petits dés de sa couleur, qui tournent puis fondent dans la sauce. */
export function Chunks({ tint, index, count, stage, clock }: { tint: string; index: number; count: number; stage: Stage; clock: Clock }) {
  return BITS.map((bit, i) => <Bit key={i} bit={bit} tint={tint} index={index} count={count} stage={stage} clock={clock} />);
}

function Bit({ bit: [r, shift, scale], tint, index, count, stage, clock }: { bit: (typeof BITS)[number]; tint: string; index: number; count: number; stage: Stage; clock: Clock }) {
  const size = stage.food * 0.5 * scale;
  const born = sinkAt(index, count) + 0.25 + r * 0.25;
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const out = ramp(mix, born, born + 0.35);
    const melt = ramp(mix, MIX.calm + 0.1 + r * 0.3, MIX.calm + 0.7 + r * 0.3);
    const a = shift + index * 1.9 + clock.phase.get() * (1.12 - r * 0.3);
    return {
      opacity: out > 0 ? Math.min(1, out * 3) * (1 - melt) : 0,
      zIndex: 18 - Math.round(Math.sin(a) * r * 12),
      transform: [
        { translateX: stage.cx + Math.cos(a) * stage.rx * r - size / 2 },
        { translateY: stage.cy - Math.sin(a) * stage.ry * r - size * 0.62 + (1 - r) * stage.ry * 0.3 - Math.sin(Math.PI * out) * stage.food * 0.3 + melt * size * 0.35 },
        { rotate: `${Math.sin(a * 0.7 + index) * 16}deg` },
        { scale: 0.5 + out * 0.5 - melt * 0.4 },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Image source={CUBE} tintColor={tint} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
      <Image source={CUBE_LIGHT} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
    </Animated.View>
  );
}
