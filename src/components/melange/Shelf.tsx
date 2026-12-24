import { useRef, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { Food3D, FOOD_IDS, FOODS, type FoodId } from '@/components/Food3D';
import { colors, fonts } from '@/theme/theme';
import type { Point } from './Flyer';

const COLUMNS = 4;
const SIDE = 12;
/** Vague qui part de l'aliment touché : `t` va de 0 à 1, `at` est sa case. */
export type Wave = { t: SharedValue<number>; at: SharedValue<number>; force: SharedValue<number> };

type Props = { chosen: FoodId[]; friends: FoodId[]; full: boolean; wave: Wave; bottom: number; onToggle: (id: FoodId, from: Point, cell: number) => void };

/** Le frigo : tout dort. Quand on choisit, ceux qui vont bien avec se réveillent. */
export function Shelf({ chosen, friends, full, wave, bottom, onToggle }: Props) {
  const { width } = useWindowDimensions();
  const cell = (width - SIDE * 2) / COLUMNS;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE, paddingTop: 16, paddingBottom: bottom, flexDirection: 'row', flexWrap: 'wrap' }}>
      {FOOD_IDS.map((id, i) => (
        <Cell key={id} id={id} index={i} width={cell} out={chosen.includes(id)} awake={chosen.length > 0 && friends.includes(id)} faded={chosen.length > 0 && !friends.includes(id)}
          locked={full && !chosen.includes(id)} wave={wave} onToggle={onToggle} />
      ))}
    </ScrollView>
  );
}

type CellProps = { id: FoodId; index: number; width: number; out: boolean; awake: boolean; faded: boolean; locked: boolean; wave: Wave; onToggle: Props['onToggle'] };

function Cell({ id, index, width, out, awake, faded, locked, wave, onToggle }: CellProps) {
  const spot = useRef<ComponentRef<typeof View>>(null);
  const size = Math.min(76, width * 0.86);
  const hop = useAnimatedStyle(() => {
    const t = wave.t.get();
    const at = wave.at.get();
    const far = Math.hypot((index % COLUMNS) - (at % COLUMNS), Math.floor(index / COLUMNS) - Math.floor(at / COLUMNS));
    const k = Math.min(1, Math.max(0, (t * 1.15 - far * 0.13) / 0.36));
    const lift = t > 0 && t < 1 && far > 0 ? Math.sin(k * Math.PI) * wave.force.get() * Math.max(0.35, 1 - far * 0.15) : 0;
    return { transform: [{ translateY: -lift * 17 }, { rotate: `${Math.sin(k * Math.PI * 2) * lift * 11}deg` }, { scaleY: 1 + lift * 0.09 }] };
  });
  // La place reste marquée quand l'aliment est parti.
  const seat = useAnimatedStyle(() => ({ opacity: withTiming(out ? 0.16 : faded ? 0.42 : 1, { duration: out ? 60 : 260 }) }), [out, faded]);

  const press = () => spot.current?.measureInWindow((x, y, w, h) => onToggle(id, { x: x + w / 2, y: y + h / 2 }, index));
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
