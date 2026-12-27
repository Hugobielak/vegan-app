import { useContext, useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { ArrowRight, Shuffle } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PressableScale } from '@/components/ui';
import { MotionContext } from '@/components/motion';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { AROUND, PLATES, PROPS } from '@/data/assiettes';
import { haptics } from '@/lib/haptics';
import { plateShown } from '@/lib/ouverture';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { useTilt } from '@/lib/tilt';
import { colors, fonts, springs } from '@/theme/theme';

const LEAVES = require('../../assets/images/table/feuillage.webp');
const SHADOW = require('../../assets/images/table/ombre.webp');
const GLOSS = require('../../assets/images/table/reflet.webp');
const STEAM = require('../../assets/images/table/vapeur.webp');

/** Le doigt parcourt cette distance pour passer d'une assiette à la suivante. */
const STEP = 250;
/** La table est lourde : elle part doucement et se pose sans rebondir longtemps. */
const TABLE = { stiffness: 62, damping: 13.5, mass: 1 } as const;
const MARGIN = 22;
/** Les images des assiettes ont une marge, pour les feuilles qui dépassent du bord (`MARGE` dans detourer.py). */
const BLEED = 0.08;

/** Où sont posés les ingrédients : angle autour de l'assiette, distance et taille (en part de l'assiette), profondeur. */
const SLOTS = [
  { angle: 137, far: 0.555, size: 0.36, depth: 1 },
  { angle: 38, far: 0.565, size: 0.33, depth: 0.6 },
  { angle: -48, far: 0.57, size: 0.31, depth: 1.4 },
] as const;

/** Place d'une assiette par rapport à celle du milieu, de -n/2 à n/2 : la table est ronde. */
function offset(k: number, pos: number, n: number) {
  'worklet';
  const o = (((k - pos) % n) + n) % n;
  return o > n / 2 ? o - n : o;
}

/** L'assiette est la plus grande possible, tant que le scanner se voit sans défiler. */
export function useTableSize() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 700;
  const text = compact ? 124 : 156;
  const scan = compact ? 66 : 74;
  const room = height - insets.top - insets.bottom - TAB_BAR_HEIGHT - text - scan - (compact ? 38 : 46);
  const size = Math.round(Math.max(210, Math.min(width * 0.86, 520, room)));
  // Le reste de la place va au-dessus et au-dessous de l'assiette : elle respire.
  const air = Math.max(0, Math.min(56, room - size));
  return { compact, text, scan, size, top: Math.round(air * 0.62), below: Math.round(air * 0.38) };
}

type Props = {
  recipes: Recipe[];
  /** Position de la table : un entier par assiette. L'écran s'en sert aussi pour la nappe. */
  pos: SharedValue<number>;
  /** De 0 à 1 à l'ouverture : l'assiette se pose, puis les ingrédients. */
  intro: SharedValue<number>;
  /** La première assiette est servie ce soir, ou déjà en train de cuire. */
  first?: 'prévu' | 'en cours';
  evening: boolean;
};

/** La table de l'accueil : on la fait tourner du doigt, chaque assiette arrive au centre. */
export function PlateTable({ recipes, pos, intro, first, evening }: Props) {
  const n = recipes.length;
  const { size, text, top, below } = useTableSize();
  const reduced = useReducedMotion();
  const visible = useContext(MotionContext);
  const tilt = useTilt();
  const [at, setAt] = useState(0);

  // L'assiette du milieu tourne très lentement sur elle-même.
  const turn = useSharedValue(0);
  const moving = visible && !reduced;
  useEffect(() => {
    if (!moving) return;
    turn.set(withRepeat(withTiming(turn.get() + 360, { duration: 150_000, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [moving, turn]);

  function arrive(index: number) {
    setAt(index);
    haptics.select();
  }
  useAnimatedReaction(() => ((Math.round(pos.get()) % n) + n) % n, (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(arrive, now);
  }, [n]);

  const from = useSharedValue(0);
  // Prise en main : l'assiette se soulève un peu de la table.
  const held = useSharedValue(0);
  const wind = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    wind.set(withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(wind);
  }, [moving, wind]);
  const settle = (to: number, velocity = 0) => {
    'worklet';
    pos.set(reduced ? to : withSpring(to, { ...TABLE, velocity }));
  };
  const pan = usePanGesture({
    enabled: n > 1,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      from.set(pos.get());
      held.set(withSpring(1, springs.soft));
    },
    onUpdate: (e) => {
      'worklet';
      pos.set(from.get() - e.translationX / STEP);
    },
    onDeactivate: (e) => {
      'worklet';
      held.set(withSpring(0, springs.pop));
      const moved = -e.translationX / STEP;
      const push = Math.abs(e.velocityX) > 350 ? -Math.sign(e.velocityX) : Math.abs(moved) > 0.3 ? Math.sign(moved) : 0;
      settle(Math.round(from.get()) + (e.canceled ? 0 : push), -e.velocityX / STEP);
    },
  });

  const recipe = recipes[at] ?? recipes[0];
  const cooking = first === 'en cours' && recipe.id === recipes[0].id;
  const open = (r: Recipe) => router.push({ pathname: '/recette/[id]', params: { id: r.id } });
  // Lâcher une assiette qu'on fait tourner ne doit pas ouvrir sa recette.
  const tap = (r: Recipe) => {
    if (Math.abs(pos.get() - Math.round(pos.get())) > 0.03) return;
    haptics.tap();
    open(r);
  };
  const when = evening ? 'ce soir' : 'aujourd’hui';
  const eyebrow = cooking ? 'Tu en étais là' : at === 0 && first ? `Prévu ${when}` : evening ? 'Ce soir' : 'Aujourd’hui';

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: top + size + below + text }}>
        {recipes.map((r, k) => <Place key={r.id} recipe={r} k={k} n={n} size={size} top={top} held={held} wind={wind} pos={pos} intro={intro} turn={turn} tilt={tilt} active={k === at} onPress={() => tap(r)} />)}
        {moving ? <Steam size={size} top={top} pos={pos} hot={recipes.map((r) => PLATES[r.id]?.hot ?? false)} /> : null}
        <Leaves wind={wind} intro={intro} tilt={tilt} />
        <View style={{ position: 'absolute', left: MARGIN, right: MARGIN, top: top + size + below, height: text, zIndex: 4 }}>
          <View style={{ height: 34, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.heavy, fontSize: 15, lineHeight: 21, color: colors.strong }}>{eyebrow}</AppText>
            {n > 1 ? <View aria-hidden style={{ flexDirection: 'row', gap: 5 }}>{recipes.map((r, k) => <Tick key={r.id} k={k} n={n} pos={pos} />)}</View> : null}
          </View>
          {recipes.map((r, k) => <Title key={r.id} title={r.title} facts={[r.minutes ? duration(r.minutes) : null, r.price !== null ? `${euros(r.price)} par personne` : null].filter(Boolean).join('  ·  ')} k={k} n={n} pos={pos} active={k === at} />)}
          <View style={{ position: 'absolute', right: 0, top: 0, alignItems: 'center', gap: 6 }}>
            {n > 1 ? (
              <PressableScale accessibilityLabel="Tourner la table" onPress={() => settle(Math.round(pos.get()) + n + 1 + Math.floor(Math.random() * (n - 1)))} scaleTo={0.85} hitSlop={8}
                style={{ width: 60, height: 34, alignItems: 'center', justifyContent: 'center' }}>
                <Shuffle size={20} color={colors.ink} strokeWidth={2.3} />
              </PressableScale>
            ) : null}
            <PressableScale accessibilityLabel={cooking ? `Reprendre ${recipe.title}` : `Voir la recette, ${recipe.title}`} scaleTo={0.9}
              onPress={() => (cooking ? router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } }) : open(recipe))}
              style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <ArrowRight size={26} color={colors.onStrong} strokeWidth={2.4} />
            </PressableScale>
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

type PlaceProps = { recipe: Recipe; k: number; n: number; size: number; top: number; pos: SharedValue<number>; held: SharedValue<number>; wind: SharedValue<number>; intro: SharedValue<number>; turn: SharedValue<number>; tilt: SharedValue<number>; active: boolean; onPress: () => void };

/** Un plat et ce qui l'entoure. */
function Place({ recipe, k, n, size, top, pos, held, wind, intro, turn, tilt, active, onPress }: PlaceProps) {
  const { width } = useWindowDimensions();
  const orbit = Math.max(width, size) * 1.18;
  const place = useAnimatedStyle(() => {
    const o = offset(k, pos.get(), n);
    const w = o * 0.9;
    return {
      opacity: Math.abs(o) < 1.7 ? 1 : 0,
      zIndex: Math.abs(o) < 0.5 ? 2 : 1,
      transform: [{ translateX: Math.sin(w) * orbit * 1.12 }, { translateY: (1 - Math.cos(w)) * orbit * 0.5 }, { scale: (1 - 0.14 * Math.min(1, Math.abs(o))) * (1 + 0.32 * (1 - intro.get())) }],
    };
  });
  const press = useSharedValue(0);
  // Soulevée, l'assiette grandit à peine et son ombre s'éloigne : c'est ce qui donne la hauteur.
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * held.get() }, { scale: 1 + 0.025 * held.get() - 0.03 * press.get() }] }));
  const cast = useAnimatedStyle(() => ({ opacity: 1 - 0.18 * held.get(), transform: [{ translateX: 7 * held.get() }, { translateY: 11 * held.get() }, { scale: 1 + 0.03 * held.get() - 0.03 * press.get() }] }));
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${offset(k, pos.get(), n) * 130 + turn.get() - 50 * (1 - intro.get())}deg` }] }));
  const plate = PLATES[recipe.id];
  return (
    <Animated.View pointerEvents={active ? 'box-none' : 'none'} style={[{ position: 'absolute', top, left: (width - size) / 2, width: size, height: size }, place]}>
      {(plate?.around ?? AROUND).map((name, slot) => <Ingredient key={name} source={PROPS[name]} slot={slot} k={k} n={n} size={size} pos={pos} intro={intro} tilt={tilt} wind={wind} />)}
      {/* L'ombre et le reflet restent en place pendant que l'assiette tourne : la lumière, elle, ne bouge pas. */}
      <Animated.View style={[{ position: 'absolute', left: -size / 4, top: -size / 4, width: size * 1.5, height: size * 1.5, pointerEvents: 'none' }, cast]}>
        <Image source={SHADOW} style={{ flex: 1 }} accessible={false} />
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, up]}>
        <Pressable accessible={false} onPress={onPress} onPressIn={() => press.set(withSpring(1, springs.press))} onPressOut={() => press.set(withSpring(0, springs.pop))} style={{ flex: 1, borderRadius: size / 2 }}>
          <Animated.View pointerEvents="none" style={[{ flex: 1 }, spin]}>
            {plate ? <Image source={plate.image} style={{ position: 'absolute', left: -size * BLEED / 2, top: -size * BLEED / 2, width: size * (1 + BLEED), height: size * (1 + BLEED) }} contentFit="cover" priority={k === 0 ? 'high' : 'normal'} cachePolicy="memory-disk" onDisplay={k === 0 ? plateShown : undefined} onError={k === 0 ? plateShown : undefined} accessible={false} /> : (
              <View style={{ flex: 1, borderRadius: size / 2, backgroundColor: colors.ink, padding: size * 0.055 }}>
                <RecipePhoto recipe={recipe} iconSize={size * 0.6} style={{ flex: 1, borderRadius: size / 2 }} />
              </View>
            )}
          </Animated.View>
          <Image source={GLOSS} style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, pointerEvents: 'none' }} accessible={false} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/** Un ingrédient posé près de l'assiette. Il sort de dessous quand elle arrive, et rentre quand elle part. */
function Ingredient({ source, slot, k, n, size, pos, intro, tilt, wind }: { source: number; slot: number; k: number; n: number; size: number; pos: SharedValue<number>; intro: SharedValue<number>; tilt: SharedValue<number>; wind: SharedValue<number> }) {
  const s = SLOTS[slot];
  const a = (s.angle * Math.PI) / 180;
  const box = size * s.size;
  const style = useAnimatedStyle(() => {
    const o = offset(k, pos.get(), n);
    const late = Math.min(1, Math.max(0, intro.get() * 2.2 - 0.6 - slot * 0.2));
    // Chacun à son tour : le premier sort dès que l'assiette approche, le dernier quand elle se pose.
    const near = Math.min(1, Math.max(0, 1.25 - Math.abs(o) * (1.5 + slot * 0.45)));
    const out = near * near * (3 - 2 * near) * late;
    const far = size * s.far * (0.5 + 0.5 * out);
    return {
      opacity: Math.min(1, out * 4),
      transform: [
        { translateX: Math.cos(a) * far + tilt.get() * 9 * s.depth },
        { translateY: Math.sin(a) * far },
        { rotate: `${(1 - out) * (o < 0 ? -80 : 80) + (wind.get() - 0.5) * 3 * s.depth}deg` },
        { scale: 0.7 + 0.3 * out },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', pointerEvents: 'none', width: box, height: box, left: (size - box) / 2, top: (size - box) / 2 }, style]}>
      <Image source={source} style={{ flex: 1 }} contentFit="contain" accessible={false} />
    </Animated.View>
  );
}

/** Deux volutes au-dessus d'un plat chaud. Elles s'effacent quand la table tourne. */
function Steam({ size, top, pos, hot }: { size: number; top: number; pos: SharedValue<number>; hot: boolean[] }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 7600, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [t]);
  return [0, 1].map((k) => <Wisp key={k} k={k} t={t} size={size} top={top} pos={pos} hot={hot} />);
}

function Wisp({ k, t, size, top, pos, hot }: { k: number; t: SharedValue<number>; size: number; top: number; pos: SharedValue<number>; hot: boolean[] }) {
  const { width } = useWindowDimensions();
  const w = size * 0.46;
  const style = useAnimatedStyle(() => {
    const p = (t.get() + k / 2) % 1;
    const n = hot.length;
    const at = Math.round(pos.get());
    const still = Math.max(0, 1 - Math.abs(pos.get() - at) * 5);
    return {
      opacity: hot[((at % n) + n) % n] ? Math.sin(p * Math.PI) ** 1.4 * still * 0.85 : 0,
      transform: [{ translateY: size * (0.1 - 0.26 * p) }, { translateX: (k ? 1 : -1) * size * 0.04 * p }, { scale: 0.8 + 0.5 * p }, { scaleX: k ? -1 : 1 }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', zIndex: 3, pointerEvents: 'none', left: width / 2 - w / 2 + (k ? 0.13 : -0.1) * size, top: top + size * 0.06, width: w, height: w * 1.73 }, style]}>
      <Image source={STEAM} style={{ flex: 1 }} accessible={false} />
    </Animated.View>
  );
}

/** L'ombre d'un feuillage devant la fenêtre bouge à peine, sur la table et sur l'assiette. */
function Leaves({ wind, intro, tilt }: { wind: SharedValue<number>; intro: SharedValue<number>; tilt: SharedValue<number> }) {
  const { width } = useWindowDimensions();
  const box = Math.min(width, 520) * 1.16;
  const style = useAnimatedStyle(() => ({
    opacity: intro.get(),
    transform: [{ translateX: -26 + wind.get() * 12 - tilt.get() * 10 }, { translateY: wind.get() * 7 }, { rotate: `${-2 + wind.get() * 4}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', zIndex: 3, pointerEvents: 'none', left: 0, top: -90, width: box, height: box }, style]}>
      <Image source={LEAVES} style={{ flex: 1 }} accessible={false} />
    </Animated.View>
  );
}

/** Un trait par assiette ; celui du plat affiché s'allonge. */
function Tick({ k, n, pos }: { k: number; n: number; pos: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(offset(k, pos.get(), n)));
    return { width: 5 + 13 * near, opacity: 0.35 + 0.65 * near };
  });
  return <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: colors.ink }, style]} />;
}

function Title({ title, facts, k, n, pos, active }: { title: string; facts: string; k: number; n: number; pos: SharedValue<number>; active: boolean }) {
  const { width } = useWindowDimensions();
  const { compact } = useTableSize();
  // Le titre reste entier : plus il est long, plus il est petit, et jusqu'à trois lignes.
  const long = title.length > 34;
  const font = (long ? 25 : title.length > 22 ? 29 : 35) - (width < 360 ? 5 : compact ? 4 : 0);
  const style = useAnimatedStyle(() => {
    const o = offset(k, pos.get(), n);
    return { opacity: Math.max(0, 1 - Math.abs(o) * 2.6), transform: [{ translateX: o * 90 }, { translateY: Math.abs(o) * 26 }] };
  });
  return (
    <Animated.View aria-hidden={!active} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={[{ position: 'absolute', left: 0, right: 70, top: 36, gap: compact ? 4 : 8, pointerEvents: 'none' }, style]}>
      <AppText variant="display" accessibilityRole="header" numberOfLines={long ? 3 : 2} maxFontSizeMultiplier={1.05} style={{ fontSize: font, lineHeight: Math.round(font * 1.08), letterSpacing: -0.6 }}>{title}</AppText>
      <AppText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.bold, fontSize: compact ? 14 : 16, lineHeight: 22, opacity: 0.86 }}>{facts}</AppText>
    </Animated.View>
  );
}
