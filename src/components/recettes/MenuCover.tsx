import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MenuStage, useMeasured } from '@/components/recettes/MenuStage';
import { haptics } from '@/lib/haptics';
import type { Recipe } from '@/lib/recipes';
import { colors, lift } from '@/theme/theme';

/** On a déjà touché la couverture dans le carnet : ici, on la voit juste le temps qu'elle s'ouvre. */
const PAUSE_MS = 420;

/** La couverture descend jusqu'en bas de l'écran, par-dessus la place des boutons. */
const COVER_OVER = 92;

/** La couverture du menu du jour. Elle tourne comme celle d'un livre et laisse voir la pile de recettes. */
export function MenuCover({ recipes, onOpen, onGone }: { recipes: Recipe[]; onOpen: () => void; onGone: () => void }) {
  const still = useReducedMotion();
  const { width, height, onLayout } = useMeasured();
  const [opened, setOpened] = useState(false);
  const turn = useSharedValue(0);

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
  return (
    <Animated.View onLayout={onLayout} style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: -COVER_OVER, borderRadius: 40, backgroundColor: colors.honey, transformOrigin: 'left', zIndex: 5 }, lift, page]}>
      <View style={{ flex: 1, borderRadius: 40, overflow: 'hidden' }}>
        {width ? <MenuStage recipes={recipes} width={width} height={height} foot={44} moving settled /> : null}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.photoShade }, dim]} />
      </View>
    </Animated.View>
  );
}
