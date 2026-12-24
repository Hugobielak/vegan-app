import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  Easing, interpolateColor, useAnimatedStyle, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { FOODS, type FoodId } from '@/components/Food3D';
import { colors, springs } from '@/theme/theme';
import { BORD, BRAS, CALME, CUILLERE, MARMITE, TOURBILLON } from './marmiteImages';

const SPOON_RATIO = 957 / 206;

/**
 * Repères du rendu 3D (scripts/3d/bol.py) : le décor du mélangeur mesure 1 sur 1,62 et l'image de la marmite en est un morceau.
 * Tout est ramené à la largeur de cette image.
 */
const DECOR = 1.62;
const CROP = { left: 81 / 1080, top: 578 / 1750, width: 918 / 1080 } as const;
const px = (x: number) => (x - CROP.left) / CROP.width;
const py = (y: number) => ((y - CROP.top) * DECOR) / CROP.width;
const POT = { x: px(0.5), y: py(0.471), rx: 0.2681 / CROP.width, ry: (0.0819 * DECOR) / CROP.width } as const;
const RELIEF = { left: px(0.2238), top: py(0.387), width: (0.7762 - 0.2238) / CROP.width, height: ((0.5558 - 0.387) * DECOR) / CROP.width } as const;
export const MARMITE_RATIO = 586 / 918;
/** Centre du liquide, en part de la largeur, depuis le haut du composant. */
export const MARMITE_MOUTH = POT.y;

const smooth = (k: number) => {
  'worklet';
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
};
/** Le blanc du riz ou de l'ail se voit en traînées, mais ne délave pas le mélange. */
const PALE = new Set<FoodId>(['ail', 'riz', 'tofu', 'coco', 'chou-fleur']);
/** Couleur moyenne de ce qui a été versé. */
const mixed = (foods: FoodId[]) => foods.reduce((mix, id, i) => interpolateColor(1 / (i + 1), [0, 1], [mix, FOODS[id].tint]) as string, colors.butter as string);
const blend = (foods: FoodId[]) => mixed(foods.some((f) => !PALE.has(f)) ? foods.filter((f) => !PALE.has(f)) : foods);

type Props = {
  width: number;
  foods: FoodId[];
  /** Quelque chose a déjà été versé, même sans image 3D. */
  filled: boolean;
  /** Dernière étape : la cuillère plonge et tout commence à tourner. */
  stirring: boolean;
  /** Le minuteur tourne : ça fume. */
  simmering: boolean;
  finale: boolean;
  /** Élan donné au doigt ou à chaque étape ; il retombe tout seul. */
  spin: SharedValue<number>;
  /** 0 à 1 : le grand final, tout est avalé par le tourbillon. */
  mix: SharedValue<number>;
};
type Clock = { time: SharedValue<number>; angle: SharedValue<number>; stir: SharedValue<number>; mix: SharedValue<number>; rise: SharedValue<number>; spin: SharedValue<number> };

/** La marmite de la recette : ce qu'on ajoute flotte et s'accumule, puis tout tourne et se mélange. */
export function Marmite({ width, foods, filled, stirring, simmering, finale, spin, mix }: Props) {
  const reduced = useReducedMotion();
  const time = useSharedValue(0);
  const angle = useSharedValue(0);
  const stir = useSharedValue(0);
  const rise = useSharedValue(0);
  const dip = useSharedValue(0);
  const clock: Clock = { time, angle, stir, mix, rise, spin };
  useFrameCallback((frame) => {
    if (reduced) return;
    const dt = Math.min(0.05, (frame.timeSincePreviousFrame ?? 16) / 1000);
    time.set(time.get() + dt);
    spin.set(spin.get() * Math.exp(-dt * 1.5));
    const m = mix.get();
    angle.set(angle.get() + dt * (0.16 + stir.get() * 1.15 + spin.get() + smooth(m * 1.6) * 8.5));
  });
  const count = foods.length;
  useEffect(() => {
    rise.set(withDelay(420, withTiming(filled ? 1 : 0, { duration: 700, easing: Easing.inOut(Easing.cubic) })));
  }, [filled, rise]);
  useEffect(() => {
    stir.set(withTiming(stirring ? 1 : 0, { duration: 1100, easing: Easing.inOut(Easing.cubic) }));
  }, [stir, stirring]);
  useEffect(() => {
    if (count && !reduced) dip.set(withDelay(520, withSequence(withTiming(1, { duration: 110 }), withSpring(0, springs.soft))));
  }, [count, dip, reduced]);

  const pot = useAnimatedStyle(() => ({ transformOrigin: 'bottom', transform: [{ scaleY: 1 - dip.get() * 0.03 }, { scaleX: 1 + dip.get() * 0.015 }] }));

  return (
    <Animated.View pointerEvents="none" style={[{ width, height: width * MARMITE_RATIO }, pot]}>
      <Image source={MARMITE} style={StyleSheet.absoluteFill} contentFit="fill" accessible={false} />
      <Liquid width={width} foods={foods} clock={clock} />
      {foods.map((id, i) => <Floating key={id} id={id} index={i} count={count} width={width} clock={clock} still={reduced} />)}
      {stirring && !reduced ? <Spoon width={width} clock={clock} /> : null}
      <Image source={BORD} style={[StyleSheet.absoluteFill, { zIndex: 100 }]} contentFit="fill" accessible={false} />
      {(simmering || finale) && !reduced ? [0, 1, 2].map((i) => <Steam key={i} index={i} width={width} clock={clock} />) : null}
    </Animated.View>
  );
}

const THIRD = (Math.PI * 2) / 3;
/** Force du tourbillon, de 0 (calme) à 1. */
const whirl = (mix: number) => {
  'worklet';
  return smooth((mix - 0.06) / 0.24);
};

/** La couleur vient des aliments, un bras chacun ; les ombres et les reflets viennent du rendu 3D, posés par-dessus. */
function Liquid({ width, foods, clock }: { width: number; foods: FoodId[]; clock: Clock }) {
  const rx = width * POT.rx;
  const tint = blend(foods);
  const base = useAnimatedStyle(() => ({ backgroundColor: withTiming(tint, { duration: 900 }) }), [tint]);
  const place = useAnimatedStyle(() => ({ opacity: clock.rise.get() }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${-clock.angle.get()}rad` }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, place]}>
      <View style={{ position: 'absolute', left: POT.x * width - rx, top: POT.y * width - rx, width: rx * 2, height: rx * 2, transform: [{ scaleY: POT.ry / POT.rx }] }}>
        <Animated.View style={[{ flex: 1, borderRadius: rx, overflow: 'hidden' }, base]}>
          <Animated.View style={[{ flex: 1 }, turn]}>
            {foods.map((id, i) => <Arm key={id} id={id} index={i} count={foods.length} clock={clock} />)}
          </Animated.View>
        </Animated.View>
      </View>
      <Relief frames={CALME} width={width} clock={clock} vortex={false} />
      <Relief frames={TOURBILLON} width={width} clock={clock} vortex />
    </Animated.View>
  );
}

/** Traînée de couleur d'un aliment. Elle se marque dans le tourbillon, puis se fond dans le mélange. */
function Arm({ id, index, count, clock }: { id: FoodId; index: number; count: number; clock: Clock }) {
  const strength = PALE.has(id) ? 0.5 : 1;
  const style = useAnimatedStyle(() => {
    const m = clock.mix.get();
    return { opacity: strength * (0.55 + whirl(m) * 0.45) * (1 - smooth((m - 0.55) / 0.25) * 0.8), transform: [{ rotate: withTiming(`${(index / count) * 360}deg`, { duration: 700 }) }] };
  }, [index, count, strength]);
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Image source={BRAS} tintColor={FOODS[id].tint} style={{ flex: 1 }} contentFit="fill" transition={500} accessible={false} /></Animated.View>;
}

/** Les images du relief se fondent l'une dans l'autre : le mouvement reste continu à toute vitesse. */
function Relief({ frames, width, clock, vortex }: { frames: ImageSource[]; width: number; clock: Clock; vortex: boolean }) {
  const at = useDerivedValue(() => {
    const k = (clock.angle.get() / THIRD) % 1;
    return (k < 0 ? k + 1 : k) * frames.length;
  });
  const all = useAnimatedStyle(() => ({ opacity: vortex ? whirl(clock.mix.get()) : 1 - whirl(clock.mix.get()) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: RELIEF.left * width, top: RELIEF.top * width, width: RELIEF.width * width, height: RELIEF.height * width }, all]}>
      {frames.map((f, i) => <Frame key={i} source={f} index={i} total={frames.length} at={at} />)}
    </Animated.View>
  );
}

function Frame({ source, index, total, at }: { source: ImageSource; index: number; total: number; at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const d = Math.abs(at.get() - index);
    return { opacity: Math.max(0, 1 - Math.min(d, total - d)) };
  });
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Image source={source} style={{ flex: 1 }} contentFit="fill" accessible={false} /></Animated.View>;
}

/** Un aliment qui tombe, flotte à moitié plongé, puis suit le courant. Le cadre s'arrête à la surface : ce qui est dessous disparaît vraiment. */
function Floating({ id, index, count, width, clock, still }: { id: FoodId; index: number; count: number; width: number; clock: Clock; still: boolean }) {
  // Dès sept aliments, ils rapetissent un peu pour rester tous visibles.
  const size = width * (count > 6 ? 0.17 : 0.2);
  const tall = width * 1.6;
  const fall = useSharedValue(still ? 1 : 0);
  // L'angle d'or répartit les aliments sans que les nouveaux déplacent les anciens.
  const slot = index * 2.39996 + 2.2;
  const ring = index === 0 && count === 1 ? 0.1 : index % 3 === 2 ? 0.32 : 0.72;
  useEffect(() => {
    if (!still) fall.set(withDelay(180 + (index % 4) * 170, withTiming(1, { duration: 640, easing: Easing.bezier(0.5, 0, 0.8, 1) })));
    // Chaque aliment tombe une seule fois, à son arrivée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const at = useDerivedValue(() => {
    const m = clock.mix.get();
    const suck = smooth((m - 0.16 - (index / Math.max(1, count)) * 0.34) / 0.34);
    const a = slot + clock.angle.get() * (ring > 0.5 ? 1 : 1.35) + suck * 3;
    const r = ring * (1 - suck * 0.92);
    return { x: POT.x * width + Math.cos(a) * r * POT.rx * width, y: POT.y * width - Math.sin(a) * r * POT.ry * width + size * 0.1, depth: -Math.sin(a) * r, suck };
  });
  const box = useAnimatedStyle(() => ({
    zIndex: Math.round(40 + at.get().depth * 30),
    transform: [{ translateX: at.get().x - size }, { translateY: at.get().y - tall }],
  }));
  const body = useAnimatedStyle(() => {
    const k = fall.get();
    const { suck, depth } = at.get();
    const bob = Math.sin(clock.time.get() * 1.3 + index * 1.7) * 0.03;
    return {
      opacity: Math.min(1, k * 5) * (1 - smooth((suck - 0.85) / 0.15)),
      transform: [
        { translateY: -(1 - k) * width * 0.95 + size * (0.24 + bob + suck * 0.9 + whirl(clock.mix.get()) * 0.12) },
        { rotate: `${(index % 2 ? 1 : -1) * ((1 - k) * 130 + 7) + Math.sin(clock.time.get() * 0.9 + index) * 4 + suck * 60}deg` },
        { scale: 1 + depth * 0.1 - suck * 0.3 },
      ],
    };
  });
  const ripple = useAnimatedStyle(() => {
    const k = fall.get();
    return { zIndex: Math.round(40 + at.get().depth * 30) + 1, opacity: k < 1 ? 0 : 0.55 * (1 - at.get().suck), transform: [{ translateX: at.get().x - size * 0.42 }, { translateY: at.get().y - size * 0.1 }] };
  });
  return (
    <>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size * 2, height: tall, overflow: 'hidden' }, box]}>
        <Animated.View style={[{ position: 'absolute', left: size / 2, bottom: 0, width: size, height: size }, body]}>
          <Image source={FOODS[id].awake} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, ripple]}>
        <Svg width={size * 0.84} height={size * 0.2} viewBox="0 0 84 20">
          <Path d="M3 9c5 11 73 11 78 0" stroke={colors.white} strokeWidth={3} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </>
  );
}

/** La cuillère en bois arrive par le haut et entraîne le courant. */
function Spoon({ width, clock }: { width: number; clock: Clock }) {
  const w = width * 0.13;
  const h = w * SPOON_RATIO;
  const tall = h + width;
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.set(withDelay(250, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) })));
  }, [enter]);
  const box = useAnimatedStyle(() => {
    const a = clock.angle.get() + 0.6;
    const y = POT.y * width - Math.sin(a) * 0.5 * POT.ry * width;
    return { zIndex: Math.round(40 - Math.sin(a) * 18), transform: [{ translateX: POT.x * width - width / 2 + Math.cos(a) * 0.5 * POT.rx * width }, { translateY: y - tall }] };
  });
  const body = useAnimatedStyle(() => {
    const out = smooth((clock.mix.get() - 0.46) / 0.2);
    const up = 1 - enter.get() + out;
    return {
      opacity: Math.min(1, enter.get() * 3) * (1 - out) * (1 - out),
      transformOrigin: 'bottom',
      transform: [{ translateY: h * 0.2 - up * width * 0.5 }, { rotate: `${Math.cos(clock.angle.get() + 0.6) * 13 + 5}deg` }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width, height: tall, overflow: 'hidden' }, box]}>
      <Animated.View style={[{ position: 'absolute', left: (width - w) / 2, bottom: 0, width: w, height: h }, body]}>
        <Image source={CUILLERE} style={{ width: w, height: h }} contentFit="fill" accessible={false} />
      </Animated.View>
    </Animated.View>
  );
}

/** Une volute de vapeur, qui monte et s'étale. */
function Steam({ index, width, clock }: { index: number; width: number; clock: Clock }) {
  const style = useAnimatedStyle(() => {
    const k = (clock.time.get() * 0.36 + index / 3) % 1;
    return {
      opacity: Math.sin(k * Math.PI) * (0.8 + clock.mix.get() * 0.2),
      transform: [{ translateY: -k * width * 0.34 }, { translateX: Math.sin(k * 4 + index) * 9 }, { scale: 0.6 + k * 0.9 + clock.mix.get() * 0.7 }],
    };
  });
  const w = width * 0.34;
  return (
    <View style={{ position: 'absolute', zIndex: 101, left: width * (0.2 + index * 0.13), top: width * (MARMITE_MOUTH - 0.24) }}>
      <Animated.View style={style}>
        <Svg width={w} height={w} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={`vapeur${index}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.white} stopOpacity={0.55} /><Stop offset="1" stopColor={colors.white} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={50} cy={50} rx={42} ry={50} fill={`url(#vapeur${index})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}
