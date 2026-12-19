import { TextInput, View, type TextInputProps } from 'react-native';
import { AppText } from './AppText';
import { colors, fonts, radius, shadow } from '@/theme/theme';

export function TextField({ label, style, ...rest }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        {...rest}
        style={[
          { height: 56, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: 18,
            fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
          shadow,
          style,
        ]}
      />
    </View>
  );
}
