import { View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { AppText } from '@/components/ui';
import { Object3D } from '@/components/Object3D';
import { streakOf, useHabits, weekOf } from '@/lib/habits';
import { colors, fonts } from '@/theme/theme';

const plural = (n: number) => `${n} jour${n > 1 ? 's' : ''} actif${n > 1 ? 's' : ''}`;

/** La série et la semaine en cours. */
export function Week() {
  const { days } = useHabits();
  const now = new Date();
  const streak = streakOf(days, now);
  const week = weekOf(days, now);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {streak ? <Object3D name="flamme" size={92} /> : <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}><Flame size={54} color={colors.line} fill={colors.line} /></View>}
      <View style={{ flex: 1, gap: 11 }}>
        <View>
          <AppText variant="h2" style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.7 }}>{streak ? plural(streak) : 'Lance ta série'}</AppText>
          <AppText variant="caption">{streak ? 'Un jour manqué ne casse rien.' : 'Un scan ou un défi suffit.'}</AppText>
        </View>
        <View accessible accessibilityLabel={`${plural(week.filter((d) => d.active).length)} cette semaine`} style={{ flexDirection: 'row', gap: 6 }}>
          {week.map((d, i) => (
            <View key={i} style={{ flex: 1, gap: 5, alignItems: 'center' }}>
              <View style={{ alignSelf: 'stretch', height: 7, borderRadius: 4, backgroundColor: d.active ? colors.green : colors.line }} />
              <AppText maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontFamily: d.today ? fonts.black : fonts.bold, color: d.today ? colors.ink : colors.faint }}>{d.letter}</AppText>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
