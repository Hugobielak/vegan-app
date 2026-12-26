import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { FAMILIES, Food3D, FOODS, sizeOf, type FoodId } from '@/components/Food3D';
import { haptics } from '@/lib/haptics';
import { colors, fonts, radius } from '@/theme/theme';
import type { Point } from './Flyer';

const COLUMNS = 4;
const SIDE = 12;
type Props = { chosen: FoodId[]; friends: FoodId[]; full: boolean; bottom: number; onToggle: (id: FoodId, from: Point) => void };

/** Le frigo, rangé par rayon. Quand on choisit, ceux qui vont bien avec gardent leurs couleurs et font un petit saut. */
export function Shelf({ chosen, friends, full, bottom, onToggle }: Props) {
  const { width } = useWindowDimensions();
  const [family, setFamily] = useState<string | null>(null);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const cell = (width - SIDE * 2) / COLUMNS;
  const open = (id: string | null) => {
    haptics.select();
    setFamily(id);
    list.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 10, gap: 6 }}>
        <Tab label="Tout" on={family === null} onPress={() => open(null)} />
        {FAMILIES.map((f) => <Tab key={f.id} label={f.label} on={family === f.id} onPress={() => open(f.id)} />)}
      </ScrollView>
      <ScrollView ref={list} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE, paddingTop: 6, paddingBottom: bottom }}>
        {FAMILIES.filter((f) => family === null || family === f.id).map((f) => (
          <View key={f.id} style={{ paddingBottom: 10 }}>
            {family === null ? <AppText variant="label" accessibilityRole="header" style={{ paddingHorizontal: 10, paddingBottom: 10 }}>{f.label}</AppText> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {f.foods.map((id) => (
                <Cell key={id} id={id} width={cell} out={chosen.includes(id)} fits={chosen.length > 0 && friends.includes(id)} faded={chosen.length > 0 && !friends.includes(id)}
                  locked={full && !chosen.includes(id)} onToggle={onToggle} />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function Tab({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} haptic={false} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
      style={{ height: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: on ? colors.strong : colors.surface }}>
      <AppText variant="label" maxFontSizeMultiplier={1.1} style={{ fontSize: 14, color: on ? colors.onStrong : colors.ink }}>{label}</AppText>
    </PressableScale>
  );
}

type CellProps = { id: FoodId; width: number; out: boolean; fits: boolean; faded: boolean; locked: boolean; onToggle: Props['onToggle'] };

function Cell({ id, width, out, fits, faded, locked, onToggle }: CellProps) {
  const spot = useRef<ComponentRef<typeof View>>(null);
  const size = Math.min(88, width * 0.95);
  // Tous posés sur la même ligne, à la même distance de leur nom.
  const drop = ((1 - sizeOf(id)[1]) / 2) * size;
  // Un seul petit sursaut, quand l'aliment va avec les autres.
  const jump = useSharedValue(0);
  useEffect(() => {
    if (fits && !out) jump.set(withSequence(withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.inOut(Easing.quad) })));
  }, [fits, out, jump]);
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: -jump.get() * 7 }, { scaleY: 1 + jump.get() * 0.04 }] }));
  // La place reste marquée quand l'aliment est parti.
  const seat = useAnimatedStyle(() => ({ opacity: withTiming(out ? 0.16 : faded ? 0.5 : 1, { duration: out ? 60 : 260 }) }), [out, faded]);

  const press = () => spot.current?.measureInWindow((x, y, w, h) => onToggle(id, { x: x + w / 2, y: y + h / 2 }));
  return (
    <PressableScale onPress={press} haptic={false} scaleTo={0.84} accessibilityRole="checkbox" accessibilityState={{ checked: out, disabled: locked }} accessibilityLabel={FOODS[id].label}
      accessibilityHint={locked ? 'La marmite est pleine' : undefined} style={{ width, alignItems: 'center', paddingBottom: 14, gap: 5 }}>
      <View ref={spot} collapsable={false} style={{ width: size, height: size }}>
        <Animated.View style={[{ top: drop, transformOrigin: 'bottom' }, hop]}>
          <Animated.View style={seat}><Food3D id={id} size={size} /></Animated.View>
        </Animated.View>
      </View>
      <AppText variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginHorizontal: -6, fontSize: 12, lineHeight: 17, fontFamily: out ? fonts.black : fonts.bold, color: out ? colors.green : faded ? colors.faint : colors.ink }}>{FOODS[id].label}</AppText>
    </PressableScale>
  );
}
