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

/** À partir de cette taille, un titre de section est réglé comme un gros titre. */
const BIG = 23;

/**
 * Resserre les gros titres selon leur taille. Les chiffres qui défilent et les polices choisies à la main gardent leurs réglages.
 * L'iPhone coupe un texte à sa boîte, et Nunito demande 1,26 fois la taille pour l'accent de « À » et le bas du « g » :
 * `room` agrandit donc la boîte sans déplacer ce qui l'entoure, et les lignes d'un même titre restent serrées.
 */
function headline(variant: Variant, style: TextProps['style']) {
  if (variant !== 'display' && variant !== 'title' && variant !== 'h2') return null;
  const { fontSize = 0, lineHeight = 0, fontFamily, fontVariant } = StyleSheet.flatten([styles[variant], { fontFamily: undefined }, style]) as TextStyle;
  if (fontFamily || fontVariant || (variant === 'h2' && fontSize < BIG)) return null;
  const pad = Math.max(0, Math.ceil((fontSize * 1.26 - lineHeight) / 2));
  const room: TextStyle = { paddingTop: pad, paddingBottom: pad, marginTop: -pad, marginBottom: -pad };
  return { room, spacing: { letterSpacing: fontSize * -0.04 } satisfies TextStyle };
}

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  const big = headline(variant, style);
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[styles[variant], big?.room, style, big?.spacing]} />;
}
