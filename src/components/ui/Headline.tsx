import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from './AppText';
import { colors, fonts } from '@/theme/theme';

/** Hauteur des deux lignes, sans `over`. */
export const HEADLINE_HEIGHT = 74;

type Props = {
  /** Petite ligne tout en haut (la date). */
  over?: string;
  /** L'amorce, fine. */
  lead: string;
  /** Le mot fort. */
  strong: string;
  /** Suite du mot fort, en petit, sur la même ligne. */
  tail?: string;
  /** À donner quand le décor est clair. */
  color?: string;
};

/**
 * Titre en deux temps : une amorce fine, puis le mot fort. Quand il change, seul le mot fort bouge.
 * L'iPhone coupe un texte à sa boîte : chaque ligne garde la hauteur entière de sa police (au moins 1,26 fois la taille),
 * que des marges négatives resserrent.
 */
export function Headline({ over, lead, strong, tail, color = colors.ink }: Props) {
  return (
    <View accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={[over, lead, strong, tail].filter(Boolean).join(' ')}>
      {over ? <AppText variant="caption" maxFontSizeMultiplier={1.1} style={{ marginBottom: 6 }}>{over}</AppText> : null}
      <AppText variant="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: 22, lineHeight: 32, marginVertical: -3, letterSpacing: -0.4, color }}>{lead}</AppText>
      <Animated.View key={strong} entering={FadeInDown.duration(280)} style={{ height: 48 }}>
        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit={strong.length > 7} maxFontSizeMultiplier={1} style={{ fontSize: 43, lineHeight: 56, flexShrink: 0, marginTop: -4, marginBottom: -4, paddingRight: 6, color }}>
          {strong}
          {tail ? <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: 20, lineHeight: 56, letterSpacing: -0.5, color }}>{` ${tail}`}</AppText> : null}
        </AppText>
      </Animated.View>
    </View>
  );
}
