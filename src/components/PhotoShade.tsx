import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/theme/theme';

/** Assombrit le bas d'une photo, en douceur, pour y poser un titre. */
export function PhotoShade({ from = 0.35 }: { from?: number }) {
  const id = `v${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset={from} stopColor={colors.photoShade} stopOpacity={0} />
          <Stop offset={from + (1 - from) * 0.5} stopColor={colors.photoShade} stopOpacity={0.42} />
          <Stop offset="1" stopColor={colors.photoShade} stopOpacity={0.86} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
