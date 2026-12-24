import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from './AppText';
import { fonts } from '@/theme/theme';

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
};

/** Titre en deux temps : une amorce fine, puis le mot fort. Quand il change, seul le mot fort bouge. */
export function Headline({ over, lead, strong, tail }: Props) {
  return (
    <View accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={[over, lead, strong, tail].filter(Boolean).join(' ')}>
      {over ? <AppText variant="caption" maxFontSizeMultiplier={1.1} style={{ marginBottom: 6 }}>{over}</AppText> : null}
      <AppText variant="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: 22, lineHeight: 26, letterSpacing: -0.4 }}>{lead}</AppText>
      <Animated.View key={strong} entering={FadeInDown.duration(280)} style={{ height: 48 }}>
        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: 43, lineHeight: 48, letterSpacing: -2 }}>
          {strong}
          {tail ? <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: 20, lineHeight: 46, letterSpacing: -0.5 }}>{` ${tail}`}</AppText> : null}
        </AppText>
      </Animated.View>
    </View>
  );
}
