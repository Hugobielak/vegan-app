import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { FILTERS, type Filter } from '@/lib/recipes';
import { colors, fonts, radius } from '@/theme/theme';

function Pill({ label, on, onPress, onPlace }: { label: string; on: boolean; onPress: () => void; onPlace: (x: number) => void }) {
  const t = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    t.set(withTiming(on ? 1 : 0, { duration: 180 }));
  }, [on, t]);
  const bg = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.get(), [0, 1], [colors.surface, colors.ink]) }));
  const fg = useAnimatedStyle(() => ({ color: interpolateColor(t.get(), [0, 1], [colors.ink, colors.white]) }));
  return (
    <Pressable accessibilityRole="radio" aria-checked={on} onPress={onPress} onLayout={(e) => onPlace(e.nativeEvent.layout.x)}>
      <Animated.View style={[{ height: 42, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: 'center' }, bg]}>
        <Animated.Text maxFontSizeMultiplier={1.2} style={[{ fontFamily: fonts.heavy, fontSize: 14 }, fg]}>{label}</Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

/** Filtres défilants : le filtre choisi vient se placer sous le pouce. */
export function FilterBar({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const places = useRef<Partial<Record<Filter, number>>>({});
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
      {FILTERS.map((f) => (
        <Pill key={f.value} label={f.label} on={f.value === value} onPlace={(x) => { places.current[f.value] = x; }}
          onPress={() => {
            haptics.select();
            onChange(f.value);
            scroll.current?.scrollTo({ x: Math.max(0, (places.current[f.value] ?? 0) - 90), animated: true });
          }} />
      ))}
    </ScrollView>
  );
}
