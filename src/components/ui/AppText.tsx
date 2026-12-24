import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/theme/theme';

type Variant = 'display' | 'title' | 'h2' | 'body' | 'label' | 'caption';
const styles: Record<Variant, TextStyle> = {
  /** Un seul par écran : c'est le moment fort. */
  display: { fontFamily: fonts.black, fontSize: 42, lineHeight: 44, letterSpacing: -1.9, color: colors.ink },
  title: { fontFamily: fonts.black, fontSize: 28, lineHeight: 36, letterSpacing: -0.8, color: colors.ink },
  h2: { fontFamily: fonts.black, fontSize: 21, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  body: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.ink },
  label: { fontFamily: fonts.heavy, fontSize: 14, color: colors.ink },
  caption: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.muted },
};

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[styles[variant], style]} />;
}
