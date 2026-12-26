import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { AppText } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { PhotoShade } from '@/components/PhotoShade';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, lift } from '@/theme/theme';
import { RecipePhoto } from './RecipePhoto';

/** Affiches de 270 x 480 à passer à `ShareSheet` (propriété `poster`). Les textes ne suivent pas la taille du système : l'image est toujours la même. */
const Big = ({ children, size, color = colors.ink }: { children: ReactNode; size: number; color?: string }) => (
  <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: size, lineHeight: size * 1.06, letterSpacing: -size * 0.043, color }}>{children}</AppText>
);
const Small = ({ children, color = colors.ink }: { children: ReactNode; color?: string }) => (
  <AppText variant="label" maxFontSizeMultiplier={1} style={{ fontSize: 13, lineHeight: 18, color }}>{children}</AppText>
);

/** Le plat cuisiné, avec la vraie photo de la personne. */
export function DishPoster({ recipe, photo }: { recipe: Recipe; photo: ImageSource | null }) {
  const facts = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? `${euros(recipe.price)} par personne` : null].filter(Boolean).join('  ·  ');
  return (
    <View style={{ flex: 1, backgroundColor: colors.photoShade }}>
      {photo ? <Image source={photo} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" /> : <RecipePhoto recipe={recipe} iconSize={190} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      <PhotoShade from={0.3} />
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 22, gap: 5 }}>
        <View style={{ marginLeft: -8, marginBottom: -4 }}><Brocco mood="chef" size={92} label="" /></View>
        <Small color={colors.white}>Cuisiné par moi</Small>
        <Big size={recipe.title.length > 40 ? 25 : 32} color={colors.white}>{recipe.title}</Big>
        {facts ? <Small color={colors.white}>{facts}</Small> : null}
        <Small color={colors.laser}>Avec Vegato</Small>
      </View>
    </View>
  );
}

const PRINTS = [[14, 0, -7], [128, 14, 6], [66, 88, -2], [4, 150, 5], [134, 158, -6]] as const;

/** Le menu composé et son prix. */
export function MenuPoster({ recipes, price, people }: { recipes: Recipe[]; price: number; people: number }) {
  const n = recipes.length;
  return (
    <View style={{ flex: 1, backgroundColor: colors.butter, padding: 20 }}>
      <Big size={34}>Mon menu{'\n'}vegan</Big>
      <View style={{ height: 268, marginTop: 10 }}>
        {recipes.slice(0, PRINTS.length).map((r, i) => {
          const [left, top, turn] = n === 1 ? [36, 34, -4] : PRINTS[i];
          const size = n === 1 ? 156 : 100;
          return (
            <View key={r.id} style={[{ position: 'absolute', left, top, padding: 4, borderRadius: 20, backgroundColor: colors.white, transform: [{ rotate: `${turn}deg` }] }, lift]}>
              <RecipePhoto recipe={r} style={{ width: size, height: size, borderRadius: 16 }} />
            </View>
          );
        })}
      </View>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
        <Big size={46} color={colors.green}>{euros(price)}</Big>
        <Small>{n} recette{n > 1 ? 's' : ''}{people > 1 ? ` pour ${people} personnes` : `, ${recipes.reduce((sum, r) => sum + r.servings, 0)} parts`}, prix estimé</Small>
        <Small color={colors.green}>Composé avec Vegato</Small>
      </View>
      <View style={{ position: 'absolute', right: 6, top: 8 }}><Brocco mood="chef" size={88} label="" /></View>
    </View>
  );
}

/** Avant, après : la recette véganisée. */
export function VeganPoster({ title, swaps }: { title: string; swaps: { from: string; to: string }[] }) {
  const shown = swaps.slice(0, 4);
  return (
    <View style={{ flex: 1, backgroundColor: colors.matcha, padding: 22 }}>
      <Small>{title || 'Ma recette'}</Small>
      <Big size={42} color={colors.green}>Véganisée</Big>
      <View style={{ marginTop: 22, gap: 15 }}>
        {shown.map((s) => (
          <View key={s.from}>
            <AppText variant="label" maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontSize: 14, lineHeight: 19, color: colors.roseInk, textDecorationLine: 'line-through' }}>{s.from}</AppText>
            <AppText variant="title" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 23, lineHeight: 28, letterSpacing: -0.7 }}>{s.to}</AppText>
          </View>
        ))}
      </View>
      <View style={{ position: 'absolute', right: 8, bottom: 26 }}><Brocco mood="joy" size={132} label="" /></View>
      <View style={{ position: 'absolute', left: 22, bottom: 20 }}><Small>Avec Vegato</Small></View>
    </View>
  );
}
