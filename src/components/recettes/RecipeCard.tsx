import { View } from 'react-native';
import { router } from 'expo-router';
import { AppText, PressableScale } from '@/components/ui';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, lift, radius } from '@/theme/theme';
import { HeartButton } from './HeartButton';
import { RecipePhoto } from './RecipePhoto';

/** Un tirage photo et deux lignes de texte. `ratio` varie d'une carte à l'autre pour donner du rythme à la grille. */
export function RecipeCard({ recipe, saved, cooked, ratio }: { recipe: Recipe; saved: boolean; cooked: number; ratio: number }) {
  const mine = recipe.source === 'manuel';
  const meta = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? euros(recipe.price) : `${recipe.servings}\u00A0pers.`].filter(Boolean).join('  ·  ');
  const note = cooked ? `Cuisinée ${cooked}\u00A0fois` : mine ? 'Ta recette' : null;
  return (
    <View>
      <PressableScale accessibilityLabel={[recipe.title, meta, note].filter(Boolean).join(', ')} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })} style={{ gap: 11 }}>
        <View style={[{ borderRadius: radius.lg, backgroundColor: colors.line }, lift, { shadowOpacity: 0.13 }]}>
          <RecipePhoto recipe={recipe} iconSize={118} style={{ aspectRatio: ratio, borderRadius: radius.lg }} />
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="h2" numberOfLines={3} style={{ fontSize: 16.5, lineHeight: 20.5, letterSpacing: -0.35 }}>{recipe.title}</AppText>
          <AppText variant="caption" numberOfLines={1}>{meta}</AppText>
          {note ? <AppText variant="caption" style={{ color: colors.green }}>{note}</AppText> : null}
        </View>
      </PressableScale>
      {/* À côté de la carte, pas dedans : un bouton dans un bouton est illisible pour VoiceOver. */}
      {mine ? null : <View style={{ position: 'absolute', top: 10, right: 10 }}><HeartButton id={recipe.id} title={recipe.title} saved={saved} size={40} /></View>}
    </View>
  );
}
