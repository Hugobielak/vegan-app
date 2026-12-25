import { Image, type ImageSource } from 'expo-image';
import { useContext, useEffect, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotionContext } from '@/components/motion';
import { useTilt } from '@/lib/tilt';
import type { Daylight } from '@/lib/daylight';
import type { ScanVerdict } from '@/lib/database.types';
import { colors } from '@/theme/theme';

type SceneName = Daylight | 'melange' | ScanVerdict;
export const SCENES: Record<SceneName, ImageSource> = {
  jour: require('../../assets/images/scenes/jour.webp'),
  soir: require('../../assets/images/scenes/soir.webp'),
  nuit: require('../../assets/images/scenes/nuit.webp'),
  melange: require('../../assets/images/scenes/melange.webp'),
  vegan: require('../../assets/images/scenes/vegan.webp'),
  vegetarien: require('../../assets/images/scenes/vegetarien.webp'),
  non_vegan: require('../../assets/images/scenes/non.webp'),
  inconnu: require('../../assets/images/scenes/inconnu.webp'),
};
/** Hauteur / largeur des rendus. */
const RATIO = 1290 / 1170;
/** Marge autour du décor, pour qu'il puisse glisser sans montrer ses bords. */
const BLEED = 1.06;

/** Les décors sont des photos de studio en 3D : un seul par écran, tout en haut, bord à bord. */
export function useSceneSize() {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const height = width * RATIO + top * 0.6;
  const zoom = height / (width * RATIO);
  return {
    width, height,
    /** Place un point du décor (de 0 à 1) à l'écran, même quand l'image est agrandie pour l'encoche. */
    at: (x: number, y: number) => ({ x: width / 2 + (x - 0.5) * width * zoom * BLEED, y: height - (1 - y) * height * BLEED }),
  };
}

/** Le décor et ce qui est posé dessus bougent ensemble : les pieds de Brocco ne quittent jamais leur ombre. */
export function Scene({ name, scroll, children }: { name: SceneName; scroll: SharedValue<number>; children?: ReactNode }) {
  const { width, height } = useSceneSize();
  const tilt = useTilt();
  const move = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [
      { translateX: tilt.get() * -9 },
      { translateY: scroll.get() > 0 ? scroll.get() * 0.32 : 0 },
      { scale: interpolate(scroll.get(), [-height, 0], [2, 1], { extrapolateLeft: Extrapolation.EXTEND, extrapolateRight: Extrapolation.CLAMP }) },
    ],
  }));
  return (
    <View style={{ width, height }}>
      <Animated.View style={[{ position: 'absolute', width, height }, move]}>
        <Image source={SCENES[name]} style={{ flex: 1, transformOrigin: 'bottom', transform: [{ scale: BLEED }] }} contentFit="cover" transition={name === 'jour' || name === 'soir' || name === 'nuit' ? 600 : 0} accessible={false} priority="high" />
      </Animated.View>
      {name === 'jour' || name === 'soir' || name === 'nuit' ? null : <Motes width={width} height={height} />}
      <Animated.View style={[{ position: 'absolute', width, height }, move]}>{children}</Animated.View>
    </View>
  );
}

/** Départ (x, y), taille, vitesse et décalage de chaque grain de lumière. */
const MOTES = [[0.16, 0.62, 5, 1, 0], [0.34, 0.8, 4, 2, 0.35], [0.47, 0.4, 3, 1, 0.6], [0.58, 0.7, 6, 1, 0.2], [0.72, 0.5, 4, 2, 0.75], [0.84, 0.78, 5, 1, 0.45], [0.93, 0.42, 3, 1, 0.9]] as const;

/** Des grains de lumière montent dans le rayon de soleil : le décor respire, sans attirer l'œil. */
function Motes({ width, height }: { width: number; height: number }) {
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const clock = useSharedValue(0);
  const moving = visible && !reduced;
  useEffect(() => {
    if (!moving) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: 16_000, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [clock, moving]);
  if (!moving) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width, height, overflow: 'hidden' }}>
      {MOTES.map((m, i) => <Mote key={i} mote={m} clock={clock} width={width} height={height} />)}
    </View>
  );
}

function Mote({ mote: [x, y, size, speed, offset], clock, width, height }: { mote: (typeof MOTES)[number]; clock: SharedValue<number>; width: number; height: number }) {
  const style = useAnimatedStyle(() => {
    const t = (clock.get() * speed + offset) % 1;
    return { opacity: Math.sin(t * Math.PI) * 0.6, transform: [{ translateX: Math.sin(t * Math.PI * 2) * 12 }, { translateY: -t * height * 0.26 }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: x * width, top: y * height, width: size, height: size, borderRadius: size, backgroundColor: colors.white }, style]} />;
}
