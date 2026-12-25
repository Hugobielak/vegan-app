import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { AppText } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Rays } from '@/components/Rays';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { SCENES } from '@/components/Scene';
import type { Recipe } from '@/lib/recipes';
import { colors, fonts, lift } from '@/theme/theme';

const TURN_MS = 22_000;
const PLATES = 6;

type Props = { recipes: Recipe[]; width: number; height: number; /** Place gardée en bas, sous les pieds de Brocco. */ foot: number; /** Faux quand l'écran n'est pas affiché : rien ne tourne pour rien. */ moving: boolean; /** Les assiettes sont déjà sorties : la scène continue celle du carnet. */ settled?: boolean };

/** « On mange quoi ? » : les plats du jour tournent autour de Brocco, comme sur un plateau. Même scène dans le carnet et sur la couverture. */
export function MenuStage({ recipes, width, height, foot, moving, settled = false }: Props) {
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  const open = useSharedValue(still || settled ? 1 : 0);
  useEffect(() => {
    if (!still && !settled) open.set(withDelay(220, withSpring(1, { damping: 14, stiffness: 70, mass: 0.9 })));
  }, [open, settled, still]);
  useEffect(() => {
    if (still || !moving) return;
    // Reprend où le plateau s'était arrêté.
    turn.set(withRepeat(withTiming(turn.get() + 1, { duration: TURN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [moving, still, turn]);

  const title = Math.min(72, width * 0.185, height * 0.15);
  const under = 20 + title * 1.75;
  const brocco = Math.min(width * 0.84, (height - foot - under * 0.86) / 1.2);
  const plate = Math.min(width * 0.29, brocco * 0.48);
  const floor = height - foot;
  const ring = { x: width / 2, y: floor - brocco * 0.42, rx: width * 0.5 - plate * 0.47, ry: plate * 0.52 };
  const dishes = recipes.slice(0, PLATES);
  const layer = (front: boolean) => dishes.map((r, i) => <Plate key={r.id} recipe={r} at={i / dishes.length} front={front} size={plate} ring={ring} turn={turn} open={open} />);
  const light = Math.max(width, height) * 1.5;

  return (
    <View pointerEvents="none" aria-hidden style={{ width, height, overflow: 'hidden', backgroundColor: colors.honey }}>
      <Image source={SCENES.melange} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="bottom" accessible={false} priority="high" />
      <View style={{ position: 'absolute', left: (width - light) / 2, top: ring.y - brocco * 0.3 - light / 2, opacity: 0.5 }}><Rays size={light} on={moving && !still} /></View>
      {layer(false)}
      <View style={{ position: 'absolute', left: (width - brocco) / 2, top: floor - brocco * 1.2 * 0.95 }}><Brocco mood="chef" size={brocco} label="" /></View>
      {layer(true)}
      <View style={{ position: 'absolute', top: 20, left: 24 }}>
        <AppText variant="h2" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: title * 0.48, lineHeight: title * 0.66, letterSpacing: -0.6 }}>On mange</AppText>
        <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: title * 1.3, lineHeight: title * 1.64, marginTop: -title * 0.34, paddingRight: 6 }}>{'quoi\u00A0?'}</AppText>
      </View>
    </View>
  );
}

type PlateProps = { recipe: Recipe; at: number; front: boolean; size: number; ring: { x: number; y: number; rx: number; ry: number }; turn: SharedValue<number>; open: SharedValue<number> };

/** Une assiette du manège. Chacune existe derrière et devant Brocco : seule celle du bon côté se voit. */
function Plate({ recipe, at, front, size, ring, turn, open }: PlateProps) {
  const style = useAnimatedStyle(() => {
    const a = (turn.get() + at + 0.08) * Math.PI * 2;
    const near = Math.sin(a);
    const out = open.get();
    return {
      opacity: near >= 0 === front ? Math.min(1, out * 3) : 0,
      transform: [
        { translateX: ring.x + Math.cos(a) * ring.rx * out - size / 2 },
        { translateY: ring.y + near * ring.ry * out - size / 2 },
        { scale: (0.82 + near * 0.24) * (0.3 + 0.7 * out) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, padding: size * 0.05, backgroundColor: colors.white }, lift, style]}>
      <RecipePhoto recipe={recipe} iconSize={size * 0.6} style={{ flex: 1, borderRadius: size / 2 }} />
    </Animated.View>
  );
}

/** Donne sa taille à la scène. */
export function useMeasured() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  return { ...size, onLayout: (e: { nativeEvent: { layout: { width: number; height: number } } }) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height }) };
}
