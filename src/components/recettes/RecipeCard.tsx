import { View } from 'react-native';
import { router } from 'expo-router';
import { AppText, PressableScale } from '@/components/ui';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, radius } from '@/theme/theme';
import { HeartButton } from './HeartButton';
import { RecipePhoto } from './RecipePhoto';

/** Une photo et deux lignes de texte, à plat : aucune ombre, pour que la grille défile sans effort. */
export function RecipeCard({ recipe, saved, cooked }: { recipe: Recipe; saved: boolean; cooked: number }) {
  const mine = recipe.source === 'manuel';
  const meta = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? euros(recipe.price) : `${recipe.servings}\u00A0pers.`].filter(Boolean).join('  ·  ');
  const note = cooked ? `Cuisinée ${cooked}\u00A0fois` : mine ? 'Ta recette' : null;
  return (
    <View>
      <PressableScale accessibilityLabel={[recipe.title, meta, note].filter(Boolean).join(', ')} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })} style={{ gap: 9 }}>
        <RecipePhoto recipe={recipe} iconSize={118} style={{ aspectRatio: 0.96, borderRadius: radius.lg }} />
        <View style={{ gap: 2 }}>
          <AppText variant="h2" numberOfLines={2} style={{ minHeight: 41, fontSize: 16.5, lineHeight: 20.5, letterSpacing: -0.35 }}>{recipe.title}</AppText>
          <AppText variant="caption" numberOfLines={1}>{meta}</AppText>
          {note ? <AppText variant="caption" style={{ color: colors.green }}>{note}</AppText> : null}
        </View>
      </PressableScale>
      {/* À côté de la carte, pas dedans : un bouton dans un bouton est illisible pour VoiceOver. */}
      {mine ? null : <View style={{ position: 'absolute', top: 8, right: 8 }}><HeartButton id={recipe.id} title={recipe.title} saved={saved} size={36} /></View>}
    </View>
  );
}
