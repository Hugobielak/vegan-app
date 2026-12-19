import { View, type ViewProps } from 'react-native';
import { radius, shadow, tones, type Tone } from '@/theme/theme';

export function Card({ tone = 'surface', style, ...rest }: ViewProps & { tone?: Tone }) {
  return (
    <View
      {...rest}
      style={[{ backgroundColor: tones[tone].bg, borderRadius: radius.lg, padding: 16 }, tone === 'surface' && shadow, style]}
    />
  );
}
