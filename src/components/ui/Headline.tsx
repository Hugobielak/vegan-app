import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from './AppText';
import { fonts } from '@/theme/theme';

/** Hauteur des deux lignes, sans `over`. */
export const HEADLINE_HEIGHT = 72;

type Props = {
  /** Petite ligne tout en haut (la date). */
  over?: string;
  /** L'amorce, fine. */
  lead: string;
  /** Le mot fort. */
  strong: string;
  /** Suite du mot fort, en petit, sur la même ligne. */
  tail?: string;
};

/**
 * L'iPhone coupe un texte à sa boîte : les lignes gardent la hauteur entière de Nunito (1,36 fois la taille), que des marges négatives resserrent,
 * et le mot fort a un peu d'air à droite, mangé sinon par l'interlettrage.
 */
/** Titre en deux temps : une amorce fine, puis le mot fort. Quand il change, seul le mot fort bouge. */
export function Headline({ over, lead, strong, tail }: Props) {
  return (
    <View accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={[over, lead, strong, tail].filter(Boolean).join(' ')}>
      {over ? <AppText variant="caption" maxFontSizeMultiplier={1.1} style={{ marginBottom: 6 }}>{over}</AppText> : null}
      <AppText variant="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: 22, lineHeight: 32, marginVertical: -3, letterSpacing: -0.4 }}>{lead}</AppText>
      <Animated.View key={strong} entering={FadeInDown.duration(280)} style={{ height: 46 }}>
        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit={strong.length > 7} maxFontSizeMultiplier={1} style={{ fontSize: 44, lineHeight: 62, marginVertical: -8, paddingRight: 6, letterSpacing: -2 }}>
          {strong}
          {tail ? <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: 20, lineHeight: 62, letterSpacing: -0.5 }}>{` ${tail}`}</AppText> : null}
        </AppText>
      </Animated.View>
    </View>
  );
}
