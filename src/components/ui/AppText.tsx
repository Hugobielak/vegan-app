import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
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

/** À partir de cette taille, un titre de section prend aussi la police de titre. */
const BIG = 23;

/** Les gros titres sont en Caprasimo. Les chiffres qui défilent et les polices choisies à la main restent en Nunito. */
function headline(variant: Variant, style: TextProps['style']): TextStyle | null {
  if (variant !== 'display' && variant !== 'title' && variant !== 'h2') return null;
  const { fontSize = 0, lineHeight = 0, fontFamily, fontVariant } = StyleSheet.flatten([styles[variant], { fontFamily: undefined }, style]) as TextStyle;
  if (fontFamily || fontVariant || (variant === 'h2' && fontSize < BIG)) return null;
  // Son dessin est déjà dense : peu de resserrement, et assez de hauteur pour que l'iPhone ne coupe pas l'accent de « À » et « É ».
  return { fontFamily: fonts.title, letterSpacing: fontSize * -0.018, lineHeight: Math.max(lineHeight, Math.round(fontSize * 1.2)) };
}

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[styles[variant], style, headline(variant, style)]} />;
}
