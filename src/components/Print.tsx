import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { colors, lift } from '@/theme/theme';

export const PRINT = { width: 158, height: 196 };

/** La photo du produit, comme un tirage posé debout sur le podium. `still` : elle est déjà là, sans entrée. */
export function Print({ uri, label, still = false }: { uri: string; label: string; still?: boolean }) {
  return (
    <Animated.View entering={still ? undefined : FadeInDown.duration(480)}>
      <View style={[{ ...PRINT, borderRadius: 24, padding: 7, backgroundColor: colors.white, transform: [{ rotate: '-4deg' }] }, lift]}>
        <Image source={uri} accessibilityLabel={label} style={{ flex: 1, borderRadius: 18, backgroundColor: colors.line }} contentFit="cover" transition={still ? 0 : 250} />
      </View>
    </Animated.View>
  );
}
