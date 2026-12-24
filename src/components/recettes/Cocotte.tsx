import { useEffect } from 'react';
import { Image, type ImageSource } from 'expo-image';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation, Easing, FadeIn, FadeOut, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, springs } from '@/theme/theme';

const VIDE: ImageSource = require('../../../assets/images/cocotte/vide.webp');
const SOUPE: ImageSource = require('../../../assets/images/cocotte/soupe.webp');
const AVANT: ImageSource = require('../../../assets/images/cocotte/avant.webp');
/** Hauteur / largeur des trois images, qui se superposent exactement. */
export const COCOTTE_RATIO = 460 / 884;

export type Food = { name: string; image: ImageSource };
/** Places dans la cocotte (centre, en part de la largeur et de la hauteur), du fond vers le bord. */
const SPOTS = [[0.38, 0.18], [0.61, 0.18], [0.5, 0.24], [0.29, 0.26], [0.71, 0.26], [0.41, 0.31], [0.59, 0.31]] as const;

type Props = {
  width: number;
  foods: Food[];
  /** Un liquide a été versé. */
  soup: boolean;
  /** Le minuteur tourne : ça mijote. */
  simmering: boolean;
  /** Change à chaque toucher : tout saute. */
  hop: SharedValue<number>;
};

/** Cocotte 3D en trois couches : les aliments tombent derrière le bord avant et flottent dedans. */
export function Cocotte({ width, foods, soup, simmering, hop }: Props) {
  const height = width * COCOTTE_RATIO;
  const reduced = useReducedMotion();
  const boil = useSharedValue(0);
  const bump = useSharedValue(0);
  const alive = simmering && !reduced;
  const layer = { position: 'absolute', width, height } as const;

  useEffect(() => {
    if (!alive) return;
    boil.set(withRepeat(withTiming(1, { duration: 640, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => {
      cancelAnimation(boil);
      boil.set(withTiming(0, { duration: 200 }));
    };
  }, [alive, boil]);
  // La cocotte s'écrase un peu quand un aliment arrive.
  const count = foods.length;
  useEffect(() => {
    if (count && !reduced) bump.set(withDelay(430, withSequence(withTiming(1, { duration: 90 }), withSpring(0, springs.pop))));
  }, [bump, count, reduced]);

  const pot = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [{ rotate: `${(boil.get() - 0.5) * (alive ? 0.7 : 0)}deg` }, { scaleY: 1 - bump.get() * 0.045 }, { scaleX: 1 + bump.get() * 0.02 }],
  }));
  const shown = foods.slice(-SPOTS.length);
  const first = foods.length - shown.length;

  return (
    <Animated.View pointerEvents="none" style={[{ width, height }, pot]}>
      <Image source={VIDE} style={layer} contentFit="fill" accessible={false} />
      {soup ? <Animated.View entering={FadeIn.delay(300).duration(600)} style={layer}><Image source={SOUPE} style={layer} contentFit="fill" accessible={false} /></Animated.View> : null}
      {shown.map((f, i) => {
        const spot = (first + i) % SPOTS.length;
        return <Falling key={f.name} food={f} x={SPOTS[spot][0] * width} y={SPOTS[spot][1] * height} size={width * 0.23} order={i} boil={boil} hop={hop} still={reduced} depth={spot} />;
      })}
      <Image source={AVANT} style={[layer, { zIndex: SPOTS.length }]} contentFit="fill" accessible={false} />
      {alive ? [0, 1, 2].map((i) => <Steam key={i} index={i} width={width} />) : null}
    </Animated.View>
  );
}

function Falling({ food, x, y, size, order, boil, hop, still, depth }: { food: Food; x: number; y: number; size: number; order: number; boil: SharedValue<number>; hop: SharedValue<number>; still: boolean; depth: number }) {
  const fall = useSharedValue(still ? 1 : 0);
  const side = order % 2 ? 1 : -1;
  useEffect(() => {
    if (!still) fall.set(withDelay(200 + order * 130, withTiming(1, { duration: 620, easing: Easing.bezier(0.5, 0, 0.75, 1) })));
    // Chaque aliment tombe une seule fois, à son arrivée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const k = fall.get();
    return {
      opacity: Math.min(1, k * 6),
      transform: [
        { translateX: side * 46 * (1 - k) },
        { translateY: interpolate(k, [0, 1], [-size * 3.4, 0]) + (boil.get() - 0.5) * side * 5 - hop.get() * (34 + depth * 5) },
        { rotate: `${side * (1 - k) * 150 + side * (7 + depth * 3) + boil.get() * side * 5 + hop.get() * side * 40}deg` },
      ],
    };
  });
  return (
    <Animated.View exiting={FadeOut.duration(200)} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, zIndex: depth }}>
      <Animated.View style={style}><Image source={food.image} style={{ width: size, height: size }} contentFit="contain" accessible={false} /></Animated.View>
    </Animated.View>
  );
}

/** Une volute de vapeur, qui monte et s'étale. */
function Steam({ index, width }: { index: number; width: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(index * 800, withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1)));
    return () => cancelAnimation(t);
  }, [index, t]);
  const style = useAnimatedStyle(() => {
    const k = t.get();
    return {
      opacity: Math.sin(k * Math.PI) * 0.9,
      transform: [{ translateY: -k * width * 0.3 }, { translateX: Math.sin(k * 5 + index) * 9 }, { scale: 0.6 + k * 0.8 }],
    };
  });
  const w = width * 0.34;
  return (
    <Animated.View style={[{ position: 'absolute', zIndex: SPOTS.length + 1, left: width * (0.2 + index * 0.13), top: -width * 0.02, width: w, height: w }, style]}>
      <Svg width={w} height={w} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`vapeur${index}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.faint} stopOpacity={0.24} /><Stop offset="1" stopColor={colors.faint} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={50} cy={50} rx={42} ry={50} fill={`url(#vapeur${index})`} />
      </Svg>
    </Animated.View>
  );
}
