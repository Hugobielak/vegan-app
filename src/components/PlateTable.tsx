import { useContext, useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { Shuffle } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PressableScale } from '@/components/ui';
import { MotionContext } from '@/components/motion';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { PLATES } from '@/data/assiettes';
import { haptics } from '@/lib/haptics';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, fonts, plateShadow } from '@/theme/theme';

/** Le doigt parcourt cette distance pour passer d'une assiette à la suivante. */
const STEP = 250;
/** La table est lourde : elle part doucement et se pose sans rebondir longtemps. */
const TABLE = { stiffness: 62, damping: 13.5, mass: 1 } as const;
/** Ce qu'on voit des assiettes voisines, sur les bords. */
const PEEK = 20;

/** Place d'une assiette par rapport à celle du milieu, de -n/2 à n/2 : la table est ronde. */
function offset(k: number, pos: number, n: number) {
  'worklet';
  const o = (((k - pos) % n) + n) % n;
  return o > n / 2 ? o - n : o;
}

/** L'assiette prend la place qui reste, pour que le scanner se voie sans défiler. */
export function useTableSize() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 700;
  const title = compact ? 94 : 112;
  const room = height - insets.top - insets.bottom - TAB_BAR_HEIGHT - title - (compact ? 248 : 258);
  return { compact, title, size: Math.round(Math.max(190, Math.min(width * 0.86, room))) };
}

type Props = {
  recipes: Recipe[];
  /** Position de la table : un entier par assiette. L'écran s'en sert aussi pour la nappe. */
  pos: SharedValue<number>;
  /** La première assiette est servie ce soir, ou déjà en train de cuire. */
  first?: 'prévu' | 'en cours';
  evening: boolean;
};

/** La table de l'accueil : on la fait tourner du doigt, chaque assiette arrive au centre. */
export function PlateTable({ recipes, pos, first, evening }: Props) {
  const n = recipes.length;
  const { size, title, compact } = useTableSize();
  const gap = compact ? 10 : 20;
  const reduced = useReducedMotion();
  const visible = useContext(MotionContext);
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
    },
    onUpdate: (e) => {
      'worklet';
      pos.set(from.get() - e.translationX / STEP);
    },
    onDeactivate: (e) => {
      'worklet';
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
  const facts = (r: Recipe, k: number) => [
    k === 0 && first === 'en cours' ? 'Tu en étais là' : k === 0 && first ? (evening ? 'Prévu ce soir' : 'Prévu aujourd’hui') : null,
    r.minutes ? duration(r.minutes) : null,
    r.price !== null ? `${euros(r.price)} par personne` : null,
  ].filter(Boolean).join('  ·  ');

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: size + gap + title + 10 + 56 }}>
        {recipes.map((r, k) => <Plate key={r.id} recipe={r} k={k} n={n} size={size} pos={pos} turn={turn} active={k === at} onPress={() => tap(r)} />)}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: size + gap, height: title }}>
          {recipes.map((r, k) => <Title key={r.id} title={r.title} facts={facts(r, k)} k={k} n={n} pos={pos} active={k === at} />)}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
          <PressableScale accessibilityLabel={cooking ? `Reprendre ${recipe.title}` : `Voir la recette, ${recipe.title}`} onPress={() => (cooking ? router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } }) : open(recipe))}
            style={{ height: 56, width: 200, borderRadius: 28, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="label" maxFontSizeMultiplier={1.1} style={{ fontSize: 17, lineHeight: 23, color: colors.onStrong }}>{cooking ? 'Reprendre' : 'Voir la recette'}</AppText>
          </PressableScale>
          {n > 1 ? (
            <PressableScale accessibilityLabel="Tourner la table" onPress={() => settle(Math.round(pos.get()) + n + 1 + Math.floor(Math.random() * (n - 1)))} scaleTo={0.9}
              style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, borderColor: colors.outline, alignItems: 'center', justifyContent: 'center' }}>
              <Shuffle size={21} color={colors.ink} strokeWidth={2.2} />
            </PressableScale>
          ) : null}
        </View>
      </View>
    </GestureDetector>
  );
}

function Plate({ recipe, k, n, size, pos, turn, active, onPress }: { recipe: Recipe; k: number; n: number; size: number; pos: SharedValue<number>; turn: SharedValue<number>; active: boolean; onPress: () => void }) {
  const { width } = useWindowDimensions();
  const orbit = (width / 2 - PEEK + size * 0.35) / Math.sin(0.92);
  const place = useAnimatedStyle(() => {
    const o = offset(k, pos.get(), n);
    const w = o * 0.92;
    return {
      opacity: Math.abs(o) < 1.6 ? 1 : 0,
      zIndex: Math.abs(o) < 0.5 ? 2 : 1,
      transform: [{ translateX: Math.sin(w) * orbit }, { translateY: (1 - Math.cos(w)) * orbit * 0.88 }, { scale: 1 - 0.3 * Math.min(1, Math.abs(o)) }],
    };
  });
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${offset(k, pos.get(), n) * 130 + turn.get()}deg` }] }));
  const plate = PLATES[recipe.id];
  return (
    <Animated.View pointerEvents={active ? 'auto' : 'none'} style={[{ position: 'absolute', top: 0, left: (width - size) / 2, width: size, height: size }, place]}>
      {/* L'ombre reste en place pendant que l'assiette tourne. */}
      <View style={[{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: size / 2, backgroundColor: colors.photoShade }, plateShadow]} />
      <Pressable accessible={false} onPress={onPress} style={{ flex: 1 }}>
        <Animated.View pointerEvents="none" style={[{ flex: 1 }, spin]}>
          {plate ? <Image source={plate.image} style={{ flex: 1 }} contentFit="cover" priority={k < 2 ? 'high' : 'normal'} accessible={false} /> : (
            <View style={{ flex: 1, borderRadius: size / 2, backgroundColor: colors.ink, padding: size * 0.055 }}>
              <RecipePhoto recipe={recipe} iconSize={size * 0.6} style={{ flex: 1, borderRadius: size / 2 }} />
            </View>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function Title({ title, facts, k, n, pos, active }: { title: string; facts: string; k: number; n: number; pos: SharedValue<number>; active: boolean }) {
  const { width } = useWindowDimensions();
  const { compact } = useTableSize();
  const small = width < 360 || compact;
  const long = title.length > 34;
  const font = (long ? 27 : 34) - (small ? 5 : 0);
  const style = useAnimatedStyle(() => {
    const o = offset(k, pos.get(), n);
    return { opacity: Math.max(0, 1 - Math.abs(o) * 2.6), transform: [{ translateX: o * 90 }] };
  });
  return (
    <Animated.View aria-hidden={!active} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={[{ position: 'absolute', left: 24, right: 24, bottom: 0, top: 0, justifyContent: 'center', gap: 9 }, style]}>
      <AppText variant="display" accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.05} style={{ textAlign: 'center', fontSize: font, lineHeight: Math.round(font * 1.06) }}>{title}</AppText>
      <AppText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ textAlign: 'center', fontFamily: fonts.bold, fontSize: small ? 14 : 16, lineHeight: 22 }}>{facts}</AppText>
    </Animated.View>
  );
}
