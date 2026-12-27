import { View } from 'react-native';
import { AppText } from '@/components/ui';
import { fonts } from '@/theme/theme';

/** « 100 % vegan ! » se lit en deux temps : l'amorce en petit, puis le mot qui compte en très grand. */
function split(title: string) {
  if (title.startsWith('100 % ')) return { lead: '100\u00A0%', strong: title.slice(6) };
  if (title === 'Végétarien, pas vegan') return { lead: 'Végétarien, mais', strong: 'pas vegan' };
  return { lead: null, strong: title };
}

/** Hauteur du titre pour une taille donnée. */
export const verdictHeight = (title: string, size: number) => size * (split(title).lead ? 1.62 : 1.26);

/** Le verdict d'un scan, en titre. `width` : place disponible, pour que le mot fort la remplisse sans déborder. */
export function VerdictTitle({ title, size, color, width, center }: { title: string; size: number; color: string; width: number; center?: boolean }) {
  const { lead, strong } = split(title);
  const big = Math.min(size, width / (strong.length * 0.6));
  const align = center ? 'center' : 'left';
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={title}>
      {lead ? <AppText variant="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: size * 0.4, lineHeight: size * 0.46, letterSpacing: -0.6, textAlign: align, color }}>{lead}</AppText> : null}
      <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: big, lineHeight: big * 1.26, marginTop: lead ? -size * 0.08 : 0, textAlign: align, color }}>{strong}</AppText>
    </View>
  );
}
