import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, springs } from '@/theme/theme';

export function ProgressBar({ value, track = colors.veil, label }: { value: number; track?: string; label?: string }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withSpring(value, springs.soft));
  }, [progress, value]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(100, Math.max(0, progress.get() * 100))}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 9, borderRadius: 5, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 9, borderRadius: 5, backgroundColor: colors.green }, fill]} />
    </View>
  );
}
