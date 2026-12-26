import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { FILTERS, type Filter } from '@/lib/recipes';
import { colors, fonts } from '@/theme/theme';

function Tab({ label, on, onPress, onPlace }: { label: string; on: boolean; onPress: () => void; onPlace: (x: number) => void }) {
  const t = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    t.set(withTiming(on ? 1 : 0, { duration: 240 }));
  }, [on, t]);
  const text = useAnimatedStyle(() => ({ color: interpolateColor(t.get(), [0, 1], [colors.faint, colors.ink]) }));
  const line = useAnimatedStyle(() => ({ opacity: t.get(), transform: [{ scaleX: 0.3 + t.get() * 0.7 }] }));
  return (
    <Pressable accessibilityRole="radio" aria-checked={on} onPress={onPress} onLayout={(e) => onPlace(e.nativeEvent.layout.x)} style={{ height: 46, justifyContent: 'center' }}>
      <Animated.Text maxFontSizeMultiplier={1.2} style={[{ fontFamily: fonts.black, fontSize: 17, letterSpacing: -0.3 }, text]}>{label}</Animated.Text>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, borderRadius: 2, backgroundColor: colors.strong }, line]} />
    </Pressable>
  );
}

/** Filtres écrits comme un sommaire : le filtre choisi vient se placer sous le pouce. */
export function FilterBar({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const places = useRef<Partial<Record<Filter, number>>>({});
  return (
    <View style={{ marginHorizontal: -20 }}>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 1, height: 1, backgroundColor: colors.hairline }} />
      <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" contentContainerStyle={{ gap: 24, paddingHorizontal: 20 }}>
        {FILTERS.map((f) => (
          <Tab key={f.value} label={f.label} on={f.value === value} onPlace={(x) => { places.current[f.value] = x; }}
            onPress={() => {
              haptics.select();
              onChange(f.value);
              scroll.current?.scrollTo({ x: Math.max(0, (places.current[f.value] ?? 0) - 90), animated: true });
            }} />
        ))}
      </ScrollView>
    </View>
  );
}
