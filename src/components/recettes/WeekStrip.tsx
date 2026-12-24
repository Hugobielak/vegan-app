import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Plus } from 'lucide-react-native';
import { AppText, PressableScale } from '@/components/ui';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import type { Day } from '@/lib/semaine';
import { colors, fonts } from '@/theme/theme';

/** Les sept prochains soirs en vignettes : d'un coup d'œil, ce qui est prévu et ce qui reste à choisir. */
export function WeekStrip({ days }: { days: Day[] }) {
  const n = days.filter((d) => d.recipe).length;
  return (
    <PressableScale accessibilityLabel={`Ta semaine, ${n} dîner${n > 1 ? 's' : ''} sur 7`} onPress={() => router.push('/semaine')} scaleTo={0.98} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <AppText variant="h2" style={{ fontSize: 25, lineHeight: 31 }}>Ta semaine</AppText>
          <AppText variant="caption">{n ? `${n} dîner${n > 1 ? 's' : ''} sur 7` : 'Sept dîners en un geste'}</AppText>
        </View>
        <ArrowRight size={22} color={colors.ink} strokeWidth={2.5} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {days.map((d) => (
          <View key={d.key} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            {d.recipe
              ? <RecipePhoto recipe={d.recipe} iconSize={36} style={{ alignSelf: 'stretch', height: 56, borderRadius: 16 }} />
              : <View style={{ alignSelf: 'stretch', height: 56, borderRadius: 16, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' }}><Plus size={15} color={colors.muted} strokeWidth={2.8} /></View>}
            <AppText maxFontSizeMultiplier={1} style={{ fontSize: 12, lineHeight: 15, fontFamily: d.today ? fonts.black : fonts.bold, color: d.today ? colors.ink : colors.muted }}>{d.short}</AppText>
          </View>
        ))}
      </View>
    </PressableScale>
  );
}
