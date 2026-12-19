import { View } from 'react-native';
import { AppText } from './AppText';
import { radius, tones, type Tone } from '@/theme/theme';

export function Chip({ label, tone = 'matcha' }: { label: string; tone?: Tone }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: tones[tone].bg, borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 6 }}>
      <AppText variant="label" style={{ fontSize: 12, color: tones[tone].fg }}>{label}</AppText>
    </View>
  );
}
