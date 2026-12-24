import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { SCENES } from '@/components/Scene';
import { haptics } from '@/lib/haptics';
import type { Recipe } from '@/lib/recipes';
import { colors, fonts, lift } from '@/theme/theme';

/** Assiettes en arc autour de Brocco : centre (part de la largeur), descente (en assiettes) et taille. */
const PLATES = [
  { x: 0.165, down: 0.92, size: 0.9 },
  { x: 0.35, down: 0, size: 1 },
  { x: 0.65, down: -0.04, size: 1.06 },
  { x: 0.835, down: 0.96, size: 0.9 },
];
/** Marge sous les pieds de Brocco. */
const FOOT = 40;
/** On a déjà touché la couverture dans le carnet : ici, on la voit juste le temps qu'elle s'ouvre. */
const PAUSE_MS = 420;

/** La couverture descend jusqu'en bas de l'écran, par-dessus la place des boutons. */
const COVER_OVER = 92;

/** La couverture du menu du jour. Elle tourne comme celle d'un livre et laisse voir la pile de recettes. */
export function MenuCover({ recipes, onOpen, onGone }: { recipes: Recipe[]; onOpen: () => void; onGone: () => void }) {
  const still = useReducedMotion();
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const [opened, setOpened] = useState(false);
  const turn = useSharedValue(0);
  const measure = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  function open() {
    if (opened) return;
    setOpened(true);
    haptics.success();
    onOpen();
    turn.set(withTiming(1, { duration: still ? 200 : 760, easing: Easing.inOut(Easing.cubic) }, (done) => { if (done) scheduleOnRN(onGone); }));
  }

  const openNow = useEffectEvent(open);
  useEffect(() => {
    const id = setTimeout(() => openNow(), PAUSE_MS);
    return () => clearTimeout(id);
  }, []);

  const page = useAnimatedStyle(() => ({
    opacity: still ? 1 - turn.get() : interpolate(turn.get(), [0.8, 1], [1, 0], 'clamp'),
    transform: still ? [] : [{ perspective: 1400 }, { rotateY: `${turn.get() * -104}deg` }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: turn.get() * 0.35 }));
  // Le titre, les assiettes puis Brocco se partagent la hauteur, quel que soit le téléphone.
  const title = Math.min(66, w * 0.185, h * 0.12);
  const under = 22 + title * 1.74;
  const free = h - FOOT - under;
  const brocco = Math.min(w * 0.8, free * 0.66);
  const plate = Math.min(w * 0.33, free * 0.36);

  return (
    <Animated.View onLayout={measure} style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: -COVER_OVER, borderRadius: 40, backgroundColor: colors.honey, transformOrigin: 'left', zIndex: 5 }, lift, page]}>
      <View aria-hidden style={{ flex: 1, borderRadius: 40, overflow: 'hidden' }}>
        <Image source={SCENES.melange} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="bottom" accessible={false} priority="high" />
        {w ? (
          <>
            {recipes.slice(0, PLATES.length).map((r, i) => {
              const { x, down, size } = PLATES[i];
              const d = plate * size;
              return (
                <View key={r.id} style={[{ position: 'absolute', left: x * w - d / 2, top: under + plate * (0.56 + down) - d / 2, width: d, height: d, borderRadius: d / 2, padding: d * 0.055, backgroundColor: colors.white }, lift]}>
                  <RecipePhoto recipe={r} iconSize={d * 0.6} style={{ flex: 1, borderRadius: d / 2 }} />
                </View>
              );
            })}
            <View style={{ position: 'absolute', left: (w - brocco) / 2, bottom: FOOT - brocco * 0.05 }}><Brocco mood="chef" size={brocco} label="" /></View>
            <View style={{ position: 'absolute', top: 22, left: 26, right: 26 }}>
              <AppText variant="h2" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: title * 0.5, lineHeight: title * 0.6, letterSpacing: -0.6 }}>On mange</AppText>
              <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: title * 1.35, lineHeight: title * 1.62, marginTop: -title * 0.29 }}>{'quoi\u00A0?'}</AppText>
            </View>
          </>
        ) : null}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.photoShade }, dim]} />
      </View>
    </Animated.View>
  );
}
