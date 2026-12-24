import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';

/** Entrée en cascade : `index` décale chaque bloc de 60 ms. */
export function Appear({ index = 0, style, children }: { index?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(440).easing(Easing.out(Easing.cubic))} style={style}>
      {children}
    </Animated.View>
  );
}
