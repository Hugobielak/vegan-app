import { View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { AppText, IconButton } from '@/components/ui';
import { useState } from 'react';
import { colors, fonts } from '@/theme/theme';

/** Réglage − / + : le chiffre monte ou descend selon le sens. */
export function Stepper({ value, onChange, min = 1, max = 12, step = 1, label, format = String, bg, valueWidth = 48 }: {
  value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; label: string; format?: (n: number) => string; bg?: string; valueWidth?: number;
}) {
  const [up, setUp] = useState(true);
  const move = (by: number) => {
    setUp(by > 0);
    onChange(Math.min(max, Math.max(min, value + by)));
  };
  const Enter = up ? FadeInDown : FadeInUp;
  return (
    <View accessible={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <IconButton icon={Minus} label={`Moins : ${label}`} bg={bg} disabled={value <= min} onPress={() => move(-step)} />
      <View accessibilityLiveRegion="polite" accessibilityLabel={`${label} : ${format(value)}`} style={{ minWidth: valueWidth, alignItems: 'center' }}>
        <Animated.View key={value} entering={Enter.duration(170)}>
          <AppText style={{ fontFamily: fonts.black, fontSize: 19, lineHeight: 26, color: colors.ink }}>{format(value)}</AppText>
        </Animated.View>
      </View>
      <IconButton icon={Plus} label={`Plus : ${label}`} bg={bg} disabled={value >= max} onPress={() => move(step)} />
    </View>
  );
}
