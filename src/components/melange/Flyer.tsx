import { useEffect } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Food3D, FOODS, sizeOf, type FoodId } from '@/components/Food3D';
import { colors } from '@/theme/theme';
import { DROP, DROP_LIGHT } from './layers';
import { MIX, ramp, sinkAt, type Clock, type Stage } from './stage';

export type Point = { x: number; y: number };
/** `fly` va de 0 (sur l'étagère) à 1 (au ras de l'eau). L'aliment en l'air et celui dans l'eau la lisent tous les deux : le relais se fait sans trou. */
export type Flight = { id: FoodId; from: Point; leaving: boolean; fly: SharedValue<number> };
export const FLIGHT_MS = 640;

/** Écrasement de la ligne d'eau, vue en biais. */
const FLAT = 0.24;
/** Part de l'aliment qui reste sous l'eau quand il flotte. */
const SUNK = 0.12;

/** Place de chaque aliment sur l'eau : toujours en couronne autour de la cuillère, plus large quand ils sont nombreux. */
const ring = (count: number) => (count === 1 ? 0.34 : Math.min(0.66, 0.36 + count * 0.04));

/** Position sur l'eau, partagée par l'aliment en vol (qui la vise) et celui qui flotte. */
function useSeat(index: number, count: number) {
  const angle = useSharedValue((index / count) * Math.PI * 2);
  const radius = useSharedValue(ring(count));
  useEffect(() => {
    angle.set(withTiming((index / count) * Math.PI * 2, { duration: 800, easing: Easing.inOut(Easing.cubic) }));
    radius.set(withTiming(ring(count), { duration: 800, easing: Easing.inOut(Easing.cubic) }));
  }, [angle, count, index, radius]);
  return { angle, radius };
}

type Props = Flight & { index: number; count: number; stage: Stage; clock: Clock; drift: SharedValue<number>; still: boolean };

/** L'aliment en l'air : une vraie parabole de l'étagère à la marmite. Il touche l'eau par le bas, puis `Floater` prend la suite. */
export function Flyer({ id, from, leaving, fly, index, count, stage, drift, still, onGone }: Props & { onGone: (id: FoodId) => void }) {
  const seat = useSeat(index, count);
  const { food } = stage;
  const half = (sizeOf(id)[1] * food) / 2;
  useEffect(() => {
    if (leaving) {
      fly.set(withTiming(0, { duration: still ? 1 : 520, easing: Easing.linear }, (done) => {
        if (done) scheduleOnRN(onGone, id);
      }));
    } else fly.set(withTiming(1, { duration: still ? 1 : FLIGHT_MS, easing: Easing.linear }));
    // Un seul trajet par changement de sens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  const style = useAnimatedStyle(() => {
    const k = fly.get();
    if (k >= 1 || k <= 0) return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 1 }] };
    const a = seat.angle.get() + drift.get();
    const r = seat.radius.get();
    const scale = 1 - Math.sin(a) * 0.07;
    const tx = stage.cx + Math.cos(a) * stage.rx * r;
    const ty = stage.cy - Math.sin(a) * stage.ry * r - half * scale;
    const px = from.x + (tx - from.x) * (0.2 + 0.8 * k) * k;
    const top = stage.cy - stage.rx * 2.1;
    const py = (1 - k) * (1 - k) * from.y + 2 * (1 - k) * k * top + k * k * ty;
    const arc = Math.sin(Math.PI * k);
    return {
      opacity: 1,
      transform: [{ translateX: px - food / 2 }, { translateY: py - food / 2 }, { rotate: `${(index % 2 ? 1 : -1) * arc * 20}deg` }, { scale: 1.1 + (scale - 1.1) * k + arc * 0.24 }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: food, height: food }, style]}><Food3D id={id} size={food} sharp /></Animated.View>;
}

/** L'aliment dans l'eau : il plonge avec son élan, remonte, suit le courant, puis le tourbillon l'avale. */
export function Floater({ id, fly, index, count, stage, clock, drift, still }: Props) {
  const seat = useSeat(index, count);
  const { food } = stage;
  const [w, h] = sizeOf(id);
  const tall = h * food;
  const wide = Math.min(1.1, w * 1.12) * food;
  /** Profondeur, en part de la hauteur : 0 au ras de l'eau, SUNK quand il flotte, 1 entièrement dessous. */
  const depth = useSharedValue(still ? SUNK : 0);
  useAnimatedReaction(
    () => fly.get() >= 1,
    (wet, before) => {
      if (still || wet === before) return;
      if (wet) depth.set(withSequence(withTiming(0.62, { duration: 170, easing: Easing.out(Easing.quad) }), withSpring(SUNK, { damping: 9, stiffness: 80, mass: 0.8 })));
      else depth.set(0);
    },
  );
  const box = tall + food * 0.3;

  const place = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count) - 0.45, sinkAt(index, count) + MIX.dip) : 0;
    const a = seat.angle.get() + drift.get();
    const r = seat.radius.get() * (1 - swallow * 0.82);
    const far = Math.sin(a);
    return {
      opacity: fly.get() >= 1 ? 1 : 0,
      zIndex: 20 - Math.round(far * r * 12),
      transformOrigin: 'bottom',
      transform: [
        { translateX: stage.cx + Math.cos(a) * stage.rx * r - food / 2 },
        // Au centre du tourbillon, la surface est plus basse.
        { translateY: stage.cy - far * stage.ry * r - box + swallow * stage.ry * 0.28 },
        { scale: 1 - far * 0.07 - swallow * 0.14 },
      ],
    };
  });
  const body = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count), sinkAt(index, count) + MIX.dip) : 0;
    const floating = Math.min(1, depth.get() / SUNK);
    const bob = still ? 0 : Math.sin(clock.time.get() * 1.5 + index * 1.7) * 0.02 * floating;
    const lean = still ? 0 : (Math.sin(clock.time.get() * 1.1 + index * 2.3) * 3 + clock.whirl.get() * 13) * floating;
    return { transform: [{ translateY: (depth.get() + bob + swallow * 1.05) * tall }, { rotate: `${lean}deg` }] };
  });
  const water = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count) + 0.2, sinkAt(index, count) + MIX.dip) : 0;
    return { opacity: Math.min(1, depth.get() / SUNK) * (1 - swallow) };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: food, height: box }, place]}>
      <Animated.View style={[{ position: 'absolute', left: (food - wide * 1.5) / 2, bottom: -wide * 0.17, width: wide * 1.5, height: wide * 0.55 }, water]}><Ripple /></Animated.View>
      {/* La ligne d'eau est une ellipse : un demi-cercle écrasé coupe l'aliment, l'image à l'intérieur est redressée. */}
      <View style={{ position: 'absolute', left: (food - wide) / 2, bottom: 0, width: wide, height: box / FLAT, overflow: 'hidden', borderBottomLeftRadius: wide / 2, borderBottomRightRadius: wide / 2, transformOrigin: 'bottom', transform: [{ scaleY: FLAT }] }}>
        <View style={{ position: 'absolute', left: 0, bottom: 0, width: wide, height: box, transformOrigin: 'bottom', transform: [{ scaleY: 1 / FLAT }] }}>
          <Animated.View style={[{ position: 'absolute', left: (wide - food) / 2, bottom: -(food - tall) / 2, width: food, height: food }, body]}><Food3D id={id} size={food} sharp /></Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

/** Ombre douce et deux ronds clairs autour de ce qui sort de l'eau. */
export function Ripple() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs><RadialGradient id="onde" cx="50%" cy="50%" r="50%"><Stop offset="0.35" stopColor={colors.photoShade} stopOpacity={0.3} /><Stop offset="1" stopColor={colors.photoShade} stopOpacity={0} /></RadialGradient></Defs>
      <Ellipse cx={50} cy={50} rx={50} ry={50} fill="url(#onde)" />
      <Ellipse cx={50} cy={52} rx={37} ry={35} fill="none" stroke={colors.white} strokeOpacity={0.5} strokeWidth={1.5} />
      <Ellipse cx={50} cy={52} rx={46} ry={44} fill="none" stroke={colors.white} strokeOpacity={0.18} strokeWidth={1.1} />
    </Svg>
  );
}

const DROPS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * (0.1 + 0.8 * (i / 8));
  return { dx: Math.cos(a) * (0.5 + ((i * 37) % 10) / 16), up: 0.65 + ((i * 53) % 10) / 16, size: 0.07 + ((i * 29) % 7) / 110 };
});

/** Deux ronds dans l'eau et une couronne de gouttes, à l'arrivée d'un aliment ou de la recette. */
export function Splash({ tint, x, y, size, delay, still }: { tint: string; x: number; y: number; size: number; delay: number; still: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!still) t.set(withDelay(delay, withTiming(1, { duration: 760, easing: Easing.linear })));
  }, [delay, still, t]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      <Ring t={t} size={size} lag={0} />
      <Ring t={t} size={size} lag={0.22} />
      {DROPS.map((d, i) => <Drop key={i} t={t} drop={d} size={size} tint={tint} />)}
    </View>
  );
}

function Ring({ t, size, lag }: { t: SharedValue<number>; size: number; lag: number }) {
  const style = useAnimatedStyle(() => {
    const k = Math.max(0, Math.min(1, (t.get() - lag) / (1 - lag)));
    const out = 1 - (1 - k) * (1 - k);
    return { opacity: k > 0 && k < 1 ? (1 - k) * 0.85 : 0, transform: [{ scaleY: 0.5 }, { scale: 0.35 + out * 0.95 }] };
  });
  const w = size * 1.7;
  return <Animated.View style={[{ position: 'absolute', left: -w / 2, top: -w / 2, width: w, height: w, borderRadius: w / 2, borderWidth: 2.5, borderColor: colors.white }, style]} />;
}

/** Une goutte de bouillon : ronde, brillante, elle s'étire en montant. */
function Drop({ t, drop, size, tint }: { t: SharedValue<number>; drop: (typeof DROPS)[number]; size: number; tint: string }) {
  // L'image de la goutte garde une marge : la boule en occupe la moitié.
  const w = size * drop.size * 3.2;
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, t.get() / 0.72);
    const speed = Math.abs(1 - 2 * k);
    return {
      opacity: k > 0 && k < 1 ? 1 : 0,
      transform: [{ translateX: drop.dx * size * k }, { translateY: -drop.up * size * 4 * k * (1 - k) }, { rotate: `${drop.dx * 40 * (1 - 2 * k)}deg` }, { scaleX: (1 - k * 0.35) * (1 - speed * 0.18) }, { scaleY: (1 - k * 0.35) * (1 + speed * 0.3) }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: -w / 2, top: -w / 2, width: w, height: w }, style]}>
      <Image source={DROP} tintColor={tint} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
      <Image source={DROP_LIGHT} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
    </Animated.View>
  );
}

export const tintOf = (id: FoodId) => FOODS[id].tint;
