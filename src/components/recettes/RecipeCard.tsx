import { View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Chip, PressableScale } from '@/components/ui';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, radius, shadow } from '@/theme/theme';
import { HeartButton } from './HeartButton';
import { RecipePhoto } from './RecipePhoto';

export function RecipeCard({ recipe, saved, cooked }: { recipe: Recipe; saved: boolean; cooked: number }) {
  const mine = recipe.source === 'manuel';
  const meta = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? `${euros(recipe.price)} / pers.` : `${recipe.servings}\u00A0pers.`].filter(Boolean).join(' · ');
  return (
    <View>
      <PressableScale accessibilityLabel={`${recipe.title}, ${meta}`} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })} style={{ gap: 8 }}>
        <View style={[{ borderRadius: radius.lg, backgroundColor: colors.surface }, shadow]}>
          <RecipePhoto recipe={recipe} style={{ aspectRatio: 1.08, borderRadius: radius.lg }} />
          {cooked || mine ? (
            <View style={{ position: 'absolute', left: 9, bottom: 9 }}>
              <Chip label={cooked ? `Cuisinée ${cooked}\u00A0fois` : 'Ma recette'} tone={cooked ? 'matcha' : 'butter'} />
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 4 }}>
          <AppText variant="label" numberOfLines={2} style={{ fontSize: 15, lineHeight: 19.5 }}>{recipe.title}</AppText>
          <AppText variant="caption" numberOfLines={1} style={{ fontSize: 12.5 }}>{meta}</AppText>
        </View>
      </PressableScale>
      {/* À côté de la carte, pas dedans : un bouton dans un bouton est illisible pour VoiceOver. */}
      {mine ? null : <View style={{ position: 'absolute', top: 9, right: 9 }}><HeartButton id={recipe.id} title={recipe.title} saved={saved} size={38} /></View>}
    </View>
  );
}
