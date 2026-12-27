import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Object3D } from '@/components/Object3D';
import { recipePhoto, type Recipe } from '@/lib/recipes';
import { colors } from '@/theme/theme';

/** Photo de la recette. Sans photo : la cocotte 3D, posée sur un fond beige. */
export function RecipePhoto({ recipe, style, iconSize = 96, instant = false }: { recipe: Recipe; /** Sans fondu : la photo est déjà connue, elle doit être là dès le début de la transition. */ instant?: boolean; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  const source = recipePhoto(recipe);
  return (
    <View pointerEvents="none" style={[{ backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {source ? <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={instant ? 0 : 220} recyclingKey={recipe.id} /> : <Object3D name="cuisine" size={iconSize} />}
    </View>
  );
}
