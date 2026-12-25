import type { ComponentRef, Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { AppText } from './AppText';
import { colors, fonts, radius, shadow } from '@/theme/theme';

/** `flat` : à utiliser dans une carte (fond de l'écran, sans ombre). */
export function TextField({ label, flat, style, ref, ...rest }: TextInputProps & { label?: string; flat?: boolean; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        keyboardAppearance="dark"
        selectionColor={colors.strong}
        placeholderTextColor={colors.faint}
        {...rest}
        style={[
          { height: 56, borderRadius: radius.md, backgroundColor: flat ? colors.bg : colors.surface, paddingHorizontal: 18,
            fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
          !flat && shadow,
          style,
        ]}
      />
    </View>
  );
}
