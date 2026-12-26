import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

const THIRD = (Math.PI * 2) / 3;
/** Ombres et reflets du liquide, sans couleur : un tiers de tour, en boucle, toutes les images à la suite dans une seule bande. */
const STRIPS: Record<'calme' | 'tourbillon', { source: ImageSource; frames: number }> = {
  calme: { source: require('../../../assets/images/melange/calme.webp'), frames: 12 },
  tourbillon: { source: require('../../../assets/images/melange/tourbillon.webp'), frames: 20 },
};

/**
 * Le relief 3D du liquide. Deux bandes suffisent : l'une montre les images paires, l'autre les impaires,
 * et elles se fondent l'une dans l'autre. Chacune ne change d'image que quand elle est invisible.
 */
export function Relief({ kind, width, height, angle }: { kind: keyof typeof STRIPS; width: number; height: number; angle: SharedValue<number> }) {
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Strip kind={kind} width={width} height={height} angle={angle} odd={0} />
      <Strip kind={kind} width={width} height={height} angle={angle} odd={1} />
    </View>
  );
}

function Strip({ kind, width, height, angle, odd }: { kind: keyof typeof STRIPS; width: number; height: number; angle: SharedValue<number>; odd: 0 | 1 }) {
  const { source, frames } = STRIPS[kind];
  const style = useAnimatedStyle(() => {
    const turn = (angle.get() / THIRD) % 1;
    const at = (turn < 0 ? turn + 1 : turn) * frames;
    // L'image de cette bande la plus proche, et son poids.
    const mine = Math.round((at - odd) / 2) * 2 + odd;
    return { opacity: Math.max(0, 1 - Math.abs(at - mine)), transform: [{ translateY: -(((mine % frames) + frames) % frames) * height }] };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { height: height * frames }, style]}>
      <Image source={source} style={{ width, height: height * frames }} contentFit="fill" allowDownscaling={false} priority="high" accessible={false} />
    </Animated.View>
  );
}
