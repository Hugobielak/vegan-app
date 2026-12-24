import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { CookingPot } from 'lucide-react-native';
import { recipePhoto, type Recipe } from '@/lib/recipes';
import { tones, type Tone } from '@/theme/theme';

const PLAIN: Tone[] = ['butter', 'matcha', 'lav', 'rose'];

/** Photo de la recette, ou un fond pastel stable quand il n'y en a pas. */
export function RecipePhoto({ recipe, style, iconSize = 44 }: { recipe: Recipe; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  const source = recipePhoto(recipe);
  const tone = tones[PLAIN[[...recipe.id].reduce((n, c) => n + c.charCodeAt(0), 0) % PLAIN.length]];
  return (
    <View pointerEvents="none" style={[{ backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {source ? <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={220} recyclingKey={recipe.id} /> : <CookingPot size={iconSize} color={tone.fg} strokeWidth={1.8} />}
    </View>
  );
}
