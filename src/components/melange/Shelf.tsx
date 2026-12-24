import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { Food3D, FOOD_IDS, FOODS, type FoodId } from '@/components/Food3D';
import { colors, fonts } from '@/theme/theme';
import type { Point } from './Flyer';

const COLUMNS = 4;
const SIDE = 12;
type Props = { chosen: FoodId[]; friends: FoodId[]; full: boolean; bottom: number; onToggle: (id: FoodId, from: Point) => void };

/** Le frigo : tout dort. Quand on choisit, ceux qui vont bien avec se réveillent. */
export function Shelf({ chosen, friends, full, bottom, onToggle }: Props) {
  const { width } = useWindowDimensions();
  const cell = (width - SIDE * 2) / COLUMNS;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE, paddingTop: 16, paddingBottom: bottom, flexDirection: 'row', flexWrap: 'wrap' }}>
      {FOOD_IDS.map((id) => (
        <Cell key={id} id={id} width={cell} out={chosen.includes(id)} awake={chosen.length > 0 && friends.includes(id)} faded={chosen.length > 0 && !friends.includes(id)}
          locked={full && !chosen.includes(id)} onToggle={onToggle} />
      ))}
    </ScrollView>
  );
}

type CellProps = { id: FoodId; width: number; out: boolean; awake: boolean; faded: boolean; locked: boolean; onToggle: Props['onToggle'] };

function Cell({ id, width, out, awake, faded, locked, onToggle }: CellProps) {
  const spot = useRef<ComponentRef<typeof View>>(null);
  const size = Math.min(76, width * 0.86);
  // Un seul petit sursaut, quand l'aliment se réveille.
  const wake = useSharedValue(0);
  useEffect(() => {
    if (awake && !out) wake.set(withSequence(withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.inOut(Easing.quad) })));
  }, [awake, out, wake]);
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: -wake.get() * 7 }, { scaleY: 1 + wake.get() * 0.04 }] }));
  // La place reste marquée quand l'aliment est parti.
  const seat = useAnimatedStyle(() => ({ opacity: withTiming(out ? 0.16 : faded ? 0.5 : 1, { duration: out ? 60 : 260 }) }), [out, faded]);

  const press = () => spot.current?.measureInWindow((x, y, w, h) => onToggle(id, { x: x + w / 2, y: y + h / 2 }));
  return (
    <PressableScale onPress={press} haptic={false} scaleTo={0.84} accessibilityRole="checkbox" accessibilityState={{ checked: out, disabled: locked }} accessibilityLabel={FOODS[id].label}
      accessibilityHint={locked ? 'La marmite est pleine' : undefined} style={{ width, alignItems: 'center', paddingBottom: 14, gap: 3 }}>
      <View ref={spot} collapsable={false} style={{ width: size, height: size }}>
        <Animated.View style={[hop, { transformOrigin: 'bottom' }]}>
          <Animated.View style={seat}><Food3D id={id} size={size} awake={awake && !out} /></Animated.View>
        </Animated.View>
      </View>
      <AppText variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 12.5, lineHeight: 17, fontFamily: out ? fonts.black : fonts.bold, color: out ? colors.green : faded ? colors.faint : colors.ink }}>{FOODS[id].label}</AppText>
    </PressableScale>
  );
}
