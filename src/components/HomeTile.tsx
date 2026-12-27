import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Image, type ImageStyle } from 'expo-image';
import { Check } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { PROPS, type Prop } from '@/data/assiettes';
import { colors, fonts, radius, springs } from '@/theme/theme';

export type TilePhoto = { name: Prop; style: ImageStyle };

/** Une tuile de l'accueil, posée sur la nappe : de vrais ingrédients débordent du bord, le texte est en bas. */
export function HomeTile({ title, text, label, done, photos, onPress }: { title: string; text: ReactNode; label: string; done?: boolean; photos: TilePhoto[]; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} scaleTo={0.97} style={{ flex: 1, height: 196, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.tile, padding: 16, justifyContent: 'flex-end' }}>
      {photos.map(({ name, style }) => <Image key={name} source={PROPS[name]} contentFit="contain" accessible={false} style={[{ position: 'absolute' }, style]} />)}
      {done ? (
        <Animated.View entering={ZoomIn.springify().damping(springs.pop.damping).stiffness(springs.pop.stiffness)} style={{ position: 'absolute', top: 14, left: 14, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.strong, alignItems: 'center', justifyContent: 'center' }}>
          <Check size={19} color={colors.onStrong} strokeWidth={3} />
        </Animated.View>
      ) : null}
      <View style={{ gap: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20, lineHeight: 26 }}>{title}</AppText>
        <AppText numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 19, height: 38, opacity: 0.8 }}>{text}</AppText>
      </View>
    </PressableScale>
  );
}
