import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { ArrowRight } from 'lucide-react-native';
import Animated, { Easing, FadeInDown, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText, PressableScale } from '@/components/ui';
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
/** Place du bouton, en bas de la couverture. */
const FOOT = 88;

/** La couverture descend jusqu'en bas de l'écran, par-dessus la place des boutons. */
const COVER_OVER = 92;

/** La couverture du menu du jour. On la touche, elle tourne comme celle d'un livre et laisse voir la pile de recettes. */
export function MenuCover({ recipes, auto, onOpen, onGone }: { recipes: Recipe[]; /** Déjà touchée dans le carnet : elle s'ouvre toute seule. */ auto?: boolean; onOpen: () => void; onGone: () => void }) {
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
    if (!auto) return;
    const id = setTimeout(() => openNow(), 520);
    return () => clearTimeout(id);
  }, [auto]);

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
      <PressableScale accessibilityLabel={`On mange quoi\u00A0? Ouvrir les ${recipes.length} idées du jour`} haptic={false} scaleTo={0.98} onPress={open} style={{ flex: 1, borderRadius: 40, overflow: 'hidden' }}>
        <Image source={SCENES.melange} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="bottom" accessible={false} priority="high" />
        {w ? (
          <>
            {recipes.slice(0, PLATES.length).map((r, i) => {
              const { x, down, size } = PLATES[i];
              const d = plate * size;
              return (
                <Animated.View key={r.id} entering={auto ? undefined : ZoomIn.delay(160 + i * 80).springify().damping(13)} style={[{ position: 'absolute', left: x * w - d / 2, top: under + plate * (0.56 + down) - d / 2, width: d, height: d, borderRadius: d / 2, padding: d * 0.055, backgroundColor: colors.white }, lift]}>
                  <RecipePhoto recipe={r} iconSize={d * 0.6} style={{ flex: 1, borderRadius: d / 2 }} />
                </Animated.View>
              );
            })}
            <View style={{ position: 'absolute', left: (w - brocco) / 2, bottom: FOOT - brocco * 0.05 }}><Brocco mood="chef" size={brocco} label="" /></View>
            <Animated.View entering={auto ? undefined : FadeInDown.duration(420)} style={{ position: 'absolute', top: 22, left: 26, right: 26 }}>
              <AppText variant="h2" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: title * 0.5, lineHeight: title * 0.6, letterSpacing: -0.6 }}>On mange</AppText>
              <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: title * 1.35, lineHeight: title * 1.36, marginTop: -title * 0.16 }}>{'quoi\u00A0?'}</AppText>
            </Animated.View>
            <View style={{ position: 'absolute', left: 18, right: 18, bottom: 18, height: 62, borderRadius: 31, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 8 }}>
              <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 18, color: colors.white }}>{w < 300 ? `Voir les ${recipes.length} idées` : `Voir les ${recipes.length} idées du jour`}</AppText>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}><ArrowRight size={21} color={colors.ink} strokeWidth={2.6} /></View>
            </View>
          </>
        ) : null}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.photoShade }, dim]} />
      </PressableScale>
    </Animated.View>
  );
}
