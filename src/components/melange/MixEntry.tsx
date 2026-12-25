import { useContext, useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { Food3D, type FoodId } from '@/components/Food3D';
import { MotionContext } from '@/components/motion';
import { BORD, MARMITE } from '@/components/recettes/marmiteImages';
import { colors, radius } from '@/theme/theme';

const HEIGHT = 104;
/** La marmite, au format de ses images. */
const POT = { width: 178, height: (178 * 586) / 918 };
/** Largeur de la phrase. */
const TEXT = 196;
/** Aliment, centre en part de la largeur de la marmite, taille. */
const CREW: [FoodId, number, number][] = [['tomate', 0.35, 46], ['avocat', 0.51, 52], ['carotte', 0.66, 50]];

/** De l'accueil au mélangeur : les aliments sautillent dans la marmite, l'un après l'autre. */
export function MixEntry() {
  // La phrase tient sur une ligne : la marmite prend la place qui reste à côté, sans toucher les bords.
  const k = Math.min(0.76, (useWindowDimensions().width - 40 - 18 - TEXT - 8 - 12) / POT.width);
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const moving = visible && !reduced;
  useEffect(() => {
    if (!moving) return;
    t.set(0);
    t.set(withRepeat(withTiming(1, { duration: 3600, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [moving, t]);
  return (
    <PressableScale accessibilityLabel="Mélanger mes aliments pour trouver une recette" scaleTo={0.98} onPress={() => router.push('/melange')}
      style={{ height: HEIGHT, borderRadius: radius.lg, backgroundColor: colors.matcha, overflow: 'hidden', justifyContent: 'center', paddingLeft: 18, paddingRight: POT.width * k + 18 }}>
      <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 24, lineHeight: 30 }}>Mélanger</AppText>
      <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.ink, opacity: 0.8 }}>Tes aliments deviennent un plat.</AppText>
      <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: (HEIGHT - POT.height) / 2, ...POT, transformOrigin: 'right', transform: [{ scale: k }] }}>
        <Image source={MARMITE} style={{ position: 'absolute', ...POT }} contentFit="fill" accessible={false} />
        {CREW.map(([id, x, size], i) => <Hop key={id} id={id} left={x * POT.width - size / 2} size={size} index={i} t={t} />)}
        <Image source={BORD} style={{ position: 'absolute', ...POT }} contentFit="fill" accessible={false} />
      </View>
    </PressableScale>
  );
}

function Hop({ id, left, size, index, t }: { id: FoodId; left: number; size: number; index: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (t.get() - index * 0.09) / 0.2));
    const up = Math.sin(k * Math.PI);
    return { transform: [{ translateY: -up * 12 }, { rotate: `${Math.sin(k * Math.PI * 2) * 9}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left, top: POT.height * 0.33 - size * 0.5 }, style]}><Food3D id={id} size={size} /></Animated.View>;
}
