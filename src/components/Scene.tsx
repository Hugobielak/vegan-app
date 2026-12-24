import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTilt } from '@/lib/tilt';
import type { ScanVerdict } from '@/lib/database.types';

type SceneName = 'jour' | 'soir' | 'melange' | ScanVerdict;
export const SCENES: Record<SceneName, ImageSource> = {
  jour: require('../../assets/images/scenes/jour.webp'),
  soir: require('../../assets/images/scenes/soir.webp'),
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

/** Le fond glisse moins vite que ce qui est posé dessus : l'écran a de la profondeur. */
export function Scene({ name, scroll, children }: { name: SceneName; scroll: SharedValue<number>; children?: ReactNode }) {
  const { width, height } = useSceneSize();
  const tilt = useTilt();
  const back = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [
      { translateX: tilt.get() * -9 },
      { translateY: scroll.get() > 0 ? scroll.get() * 0.32 : 0 },
      { scale: interpolate(scroll.get(), [-height, 0], [2 * BLEED, BLEED], { extrapolateLeft: Extrapolation.EXTEND, extrapolateRight: Extrapolation.CLAMP }) },
    ],
  }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: tilt.get() * -14 }, { translateY: scroll.get() > 0 ? scroll.get() * 0.18 : 0 }] }));
  return (
    <View style={{ width, height }}>
      <Animated.View style={[{ position: 'absolute', width, height }, back]}>
        <Image source={SCENES[name]} style={{ flex: 1 }} contentFit="cover" accessible={false} priority="high" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', width, height }, front]}>{children}</Animated.View>
    </View>
  );
}
