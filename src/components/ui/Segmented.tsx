import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { AppText } from './AppText';
import { haptics } from '@/lib/haptics';
import { colors, radius, shadow, springs } from '@/theme/theme';

const PAD = 4;

/** Choix unique : la pastille glisse vers l'option choisie. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T | undefined; onChange: (v: T) => void }) {
  const [width, setWidth] = useState(0);
  const index = options.findIndex((o) => o.value === value);
  const cell = (width - PAD * 2) / options.length;
  const x = useSharedValue(Math.max(0, index));
  useEffect(() => {
    if (index >= 0) x.set(withSpring(index, springs.soft));
  }, [index, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * cell }] }));
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', padding: PAD, borderRadius: radius.md, backgroundColor: colors.line }}>
      {width > 0 && index >= 0 ? (
        <Animated.View style={[{ position: 'absolute', top: PAD, bottom: PAD, left: PAD, width: cell, borderRadius: radius.sm + 2, backgroundColor: colors.surface }, shadow, pill]} />
      ) : null}
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="radio" aria-checked={o.value === value}
          onPress={() => {
            if (o.value === value) return;
            haptics.select();
            onChange(o.value);
          }}
          style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" style={{ fontSize: 13.5, color: o.value === value ? colors.ink : colors.muted }}>{o.label}</AppText>
        </Pressable>
      ))}
    </View>
  );
}
