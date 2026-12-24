import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { FoodId } from '@/components/Food3D';
import { Broth } from './Broth';
import { Ripple } from './Flyer';
import { CUBE, CUBE_LIGHT, RIM, SPOON, SPOON_RATIO } from './layers';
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
      <Image source={RIM} contentFit="fill" allowDownscaling={false} accessible={false}
        style={{ position: 'absolute', left: stage.left + x0 * stage.width, top: y0 * stage.height, width: (x1 - x0) * stage.width, height: (y1 - y0) * stage.height }} />
    </View>
  );
}

/** La cuillère plonge dans le bouillon, mène le courant, puis ressort entière. Le cadre s'arrête à la surface. */
function Spoon({ stage, clock }: { stage: Stage; clock: Clock }) {
  const w = stage.food * 0.6;
  const h = w * SPOON_RATIO;
  /** Le cuilleron reste sous l'eau. */
  const under = h * 0.27;
  const box = h * 1.7;
  const frame = w * 3.4;
  const place = useAnimatedStyle(() => {
    const a = clock.phase.get() + 0.6;
    const r = 0.5;
    return {
      zIndex: 20 - Math.round(Math.sin(a) * r * 12),
      transform: [{ translateX: stage.cx + Math.cos(a) * stage.rx * r - frame / 2 }, { translateY: stage.cy - Math.sin(a) * stage.ry * r - box }],
    };
  });
  const body = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const down = ramp(mix, MIX.spoon, MIX.spoon + 0.55);
    const up = ramp(mix, MIX.calm - 0.2, MIX.calm + 0.4);
    const lift = 1 - down + up;
    return {
      opacity: Math.min(1, down * 5) * Math.min(1, (1 - up) * 3),
      transform: [{ translateY: under - lift * (under + h * 0.42) }, { rotate: `${Math.cos(clock.phase.get() + 0.6) * 12 + 4}deg` }],
    };
  });
  const wake = useAnimatedStyle(() => ({ opacity: ramp(clock.mix.get(), MIX.spoon + 0.3, MIX.spoon + 0.6) * (1 - ramp(clock.mix.get(), MIX.calm - 0.2, MIX.calm + 0.1)) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: frame, height: box }, place]}>
      <Animated.View style={[{ position: 'absolute', left: frame / 2 - w * 0.7, bottom: -w * 0.26, width: w * 1.4, height: w * 0.52 }, wake]}><Ripple /></Animated.View>
      <View style={{ position: 'absolute', left: 0, top: 0, width: frame, height: box, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: (frame - w) / 2, bottom: 0, width: w, height: h, transformOrigin: [w / 2, h - under, 0] }, body]}>
          <Image source={SPOON} style={{ flex: 1 }} contentFit="fill" allowDownscaling={false} accessible={false} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const BITS = [[0.34, 0.3, 1], [0.58, 2.4, 0.82], [0.76, 4.5, 0.92]] as const;

/** Une fois avalé, chaque aliment revient en petits dés de sa couleur, qui tournent puis fondent dans la sauce. */
export function Chunks({ tint, index, count, stage, clock }: { tint: string; index: number; count: number; stage: Stage; clock: Clock }) {
  return BITS.map((bit, i) => <Bit key={i} bit={bit} tint={tint} index={index} count={count} stage={stage} clock={clock} />);
}

function Bit({ bit: [r, shift, scale], tint, index, count, stage, clock }: { bit: (typeof BITS)[number]; tint: string; index: number; count: number; stage: Stage; clock: Clock }) {
  const size = stage.food * 0.42 * scale;
  const born = sinkAt(index, count) + 0.25 + r * 0.25;
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const out = ramp(mix, born, born + 0.35);
    const melt = ramp(mix, MIX.calm + 0.1 + r * 0.3, MIX.calm + 0.7 + r * 0.3);
    const a = shift + index * 1.9 + clock.phase.get() * (1.12 - r * 0.3);
    return {
      opacity: out > 0 ? Math.min(1, out * 3) * (1 - melt) : 0,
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
