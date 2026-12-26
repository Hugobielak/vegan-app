import { View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Lock, Plus } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import type { Day } from '@/lib/semaine';
import { colors } from '@/theme/theme';

const SIZE = 44;

/** La semaine en une ligne : ce qui est prévu en pastilles, le détail à un toucher. */
export function WeekStrip({ days, locked }: { days: Day[]; locked: boolean }) {
  const planned = days.filter((d) => d.recipe);
  const n = planned.length;
  return (
    <PressableScale accessibilityLabel={`Ta semaine, ${n} dîner${n > 1 ? 's' : ''} sur 7${locked ? ', avec Premium' : ''}`} onPress={() => router.push('/semaine')} scaleTo={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 }}>
      <View style={{ flex: 1 }}>
        <AppText variant="h2" style={{ fontSize: 19, lineHeight: 25 }}>Ta semaine</AppText>
        <AppText variant="caption">{n ? `${n} dîner${n > 1 ? 's' : ''} sur 7` : 'Sept dîners en un geste'}</AppText>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {n ? planned.slice(0, 4).map((d, i) => (
          <Animated.View key={d.key} entering={ZoomIn.delay(i * 50).duration(240)} style={{ marginLeft: i ? -14 : 0, borderRadius: SIZE / 2, borderWidth: 2.5, borderColor: colors.bg }}>
            {d.recipe ? <RecipePhoto recipe={d.recipe} iconSize={30} style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2 }} /> : null}
          </Animated.View>
        )) : <View style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>{locked ? <Lock size={17} color={colors.ink} strokeWidth={2.6} /> : <Plus size={19} color={colors.ink} strokeWidth={2.6} />}</View>}
      </View>
      <ChevronRight size={20} color={colors.faint} strokeWidth={2.4} />
    </PressableScale>
  );
}
