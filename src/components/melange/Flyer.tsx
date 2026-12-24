import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Food3D, FOODS, type FoodId } from '@/components/Food3D';
import { colors } from '@/theme/theme';
import { MIX, ramp, sinkAt, type Clock, type Stage } from './stage';

export type Point = { x: number; y: number };
export type Flight = { id: FoodId; from: Point; leaving: boolean };
export const FLIGHT_MS = 640;

/** Écrasement de la ligne d'eau, vue en biais. */
const FLAT = 0.24;

/** Place de chaque aliment sur l'eau : seul, presque au centre ; nombreux, en couronne. */
const ring = (count: number) => (count === 1 ? 0.12 : Math.min(0.66, 0.36 + count * 0.04));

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

/** L'aliment en l'air : une vraie parabole de l'étagère à la marmite, sans tremblement. */
export function Flyer({ id, from, leaving, index, count, stage, drift, still, onGone }: Props & { onGone: (id: FoodId) => void }) {
  const fly = useSharedValue(still ? 1 : 0);
  const seat = useSeat(index, count);
  useEffect(() => {
    if (leaving) {
      fly.set(1);
      fly.set(withTiming(0, { duration: still ? 1 : 520, easing: Easing.linear }, (done) => {
        if (done) scheduleOnRN(onGone, id);
      }));
    } else if (!still) fly.set(withTiming(1, { duration: FLIGHT_MS, easing: Easing.linear }));
    // Un seul trajet par changement de sens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  const style = useAnimatedStyle(() => {
    const k = fly.get();
    const a = seat.angle.get() + drift.get();
    const tx = stage.cx + Math.cos(a) * stage.rx * seat.radius.get();
    const ty = stage.cy - Math.sin(a) * stage.ry * seat.radius.get() - stage.food * 0.2;
    const px = from.x + (tx - from.x) * (0.2 + 0.8 * k) * k;
    const top = stage.cy - stage.rx * 2.1;
    const py = (1 - k) * (1 - k) * from.y + 2 * (1 - k) * k * top + k * k * ty;
    const grow = Math.sin(Math.PI * k);
    return {
      opacity: k >= 1 || k <= 0 ? 0 : 1,
      transform: [{ translateX: px - stage.food / 2 }, { translateY: py - stage.food / 2 }, { rotate: `${(index % 2 ? 1 : -1) * grow * 22}deg` }, { scale: 1.12 - 0.12 * k + grow * 0.34 }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: stage.food, height: stage.food }, style]}><Food3D id={id} size={stage.food} /></Animated.View>;
}

/** L'aliment dans l'eau : le bas est immergé, il suit le courant, puis le tourbillon l'avale. */
export function Floater({ id, leaving, index, count, stage, clock, drift, still }: Props) {
  // 0 : flotte, 1 : entièrement sous l'eau.
  const under = useSharedValue(still ? 0 : 1);
  const seat = useSeat(index, count);
  const { food } = stage;
  const dry = food * 0.8;
  useEffect(() => {
    if (leaving) under.set(1);
    else if (!still) under.set(withDelay(FLIGHT_MS - 30, withSpring(0, { damping: 9, stiffness: 95, mass: 0.8 })));
  }, [leaving, still, under]);

  const place = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count) - 0.45, sinkAt(index, count) + MIX.dip) : 0;
    const a = seat.angle.get() + drift.get();
    const r = seat.radius.get() * (1 - swallow * 0.82);
    const depth = Math.sin(a);
    return {
      zIndex: 20 - Math.round(depth * r * 12),
      transform: [
        { translateX: stage.cx + Math.cos(a) * stage.rx * r - food / 2 },
        // Au centre du tourbillon, la surface est plus basse.
        { translateY: stage.cy - depth * stage.ry * r - dry + swallow * stage.ry * 0.28 },
        { scale: 1 - depth * 0.07 - swallow * 0.2 },
      ],
    };
  });
  const body = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count), sinkAt(index, count) + MIX.dip) : 0;
    const bob = still ? 0 : Math.sin(clock.time.get() * 1.5 + index * 1.7) * food * 0.018;
    const lean = still ? 0 : Math.sin(clock.time.get() * 1.1 + index * 2.3) * 3 + clock.whirl.get() * 13;
    return { transform: [{ translateY: bob + (under.get() + swallow) * dry * 1.06 }, { rotate: `${lean}deg` }] };
  });
  const water = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const swallow = mix > 0 ? ramp(mix, sinkAt(index, count) + 0.2, sinkAt(index, count) + MIX.dip) : 0;
    return { opacity: Math.min(1, Math.max(0, 1 - under.get())) * (1 - swallow) };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: food, height: dry }, place]}>
      {/* Ombre douce sur l'eau */}
      <Animated.View style={[{ position: 'absolute', left: -food * 0.12, top: dry - food * 0.3, width: food * 1.3, height: food * 0.5 }, water]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs><RadialGradient id="onde" cx="50%" cy="50%" r="50%"><Stop offset="0.35" stopColor={colors.photoShade} stopOpacity={0.34} /><Stop offset="1" stopColor={colors.photoShade} stopOpacity={0} /></RadialGradient></Defs>
          <Ellipse cx={50} cy={50} rx={50} ry={50} fill="url(#onde)" />
          <Ellipse cx={50} cy={56} rx={36} ry={24} fill="none" stroke={colors.white} strokeOpacity={0.5} strokeWidth={1.6} />
          <Ellipse cx={50} cy={56} rx={45} ry={33} fill="none" stroke={colors.white} strokeOpacity={0.2} strokeWidth={1.2} />
        </Svg>
      </Animated.View>
      {/* La ligne d'eau est une ellipse : un demi-cercle écrasé coupe l'aliment, l'image à l'intérieur est redressée. */}
      <View style={{ position: 'absolute', left: 0, bottom: 0, width: food, height: dry / FLAT, overflow: 'hidden', borderBottomLeftRadius: food / 2, borderBottomRightRadius: food / 2, transformOrigin: 'bottom', transform: [{ scaleY: FLAT }] }}>
        <View style={{ position: 'absolute', left: 0, bottom: 0, width: food, height: dry, transformOrigin: 'bottom', transform: [{ scaleY: 1 / FLAT }] }}>
          <Animated.View style={body}><Food3D id={id} size={food} /></Animated.View>
        </View>
      </View>
    </Animated.View>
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

function Drop({ t, drop, size, tint }: { t: SharedValue<number>; drop: (typeof DROPS)[number]; size: number; tint: string }) {
  const w = size * drop.size * 1.7;
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, t.get() / 0.72);
    return { opacity: k > 0 && k < 1 ? 1 : 0, transform: [{ translateX: drop.dx * size * k }, { translateY: -drop.up * size * 4 * k * (1 - k) }, { scale: 1 - k * 0.45 }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: -w / 2, top: -w / 2, width: w, height: w, borderRadius: w / 2, backgroundColor: tint, borderWidth: 1, borderColor: colors.veil }, style]} />;
}

export const tintOf = (id: FoodId) => FOODS[id].tint;
