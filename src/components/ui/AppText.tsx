import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/theme/theme';

type Variant = 'title' | 'h2' | 'body' | 'label' | 'caption';
const styles: Record<Variant, TextStyle> = {
  title: { fontFamily: fonts.black, fontSize: 28, letterSpacing: -0.8, color: colors.ink },
  h2: { fontFamily: fonts.black, fontSize: 21, letterSpacing: -0.4, color: colors.ink },
  body: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.ink },
  label: { fontFamily: fonts.heavy, fontSize: 14, color: colors.ink },
  caption: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.muted },
};

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text {...rest} style={[styles[variant], style]} />;
}
