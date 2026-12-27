import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Headline, PressableScale, Sheet } from '@/components/ui';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { haptics } from '@/lib/haptics';
import { useCarnet, type Recipe } from '@/lib/recipes';
import { planDay, useSemaine, weekAhead } from '@/lib/semaine';
import { colors } from '@/theme/theme';

/** Choisir le soir où l'on mangera cette recette. Toucher un soir déjà pris remplace son plat. */
export function PlanSheet({ recipe, onClose }: { recipe: Recipe | null; onClose: () => void }) {
  const [now] = useState(() => new Date());
  const days = weekAhead(useSemaine(), useCarnet(), now);
  return (
    <Sheet visible={!!recipe} onClose={onClose} label="Choisir un soir">
      <Headline lead="On la mange" strong={'quand\u00A0?'} />
      <View style={{ marginTop: 14 }}>
        {days.map((d, i) => {
          const here = !!recipe && d.recipe?.id === recipe.id;
          return (
            <PressableScale key={d.key} accessibilityLabel={`${d.today ? 'Ce soir' : d.name}${d.recipe ? `, prévu : ${d.recipe.title}` : ', libre'}`} haptic={false} scaleTo={0.98}
              onPress={() => {
                if (recipe) planDay(d.key, here ? null : recipe.id);
                haptics.success();
                onClose();
              }}
              style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: colors.hairline }}>
              <AppText variant="h2" style={{ width: 112, fontSize: 17 }}>{d.today ? 'Ce soir' : d.name}</AppText>
              <AppText variant="label" numberOfLines={1} style={{ flex: 1, color: here ? colors.green : colors.muted }}>{here ? 'Prévue ce soir-là' : (d.recipe?.title ?? 'Libre')}</AppText>
              {d.recipe ? <RecipePhoto recipe={d.recipe} iconSize={32} style={{ width: 40, height: 40, borderRadius: 13 }} /> : null}
            </PressableScale>
          );
        })}
      </View>
    </Sheet>
  );
}
