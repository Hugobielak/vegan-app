import { View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { colors, shadow } from '@/theme/theme';

type Props = Omit<PressableProps, 'style'> & { label: string; icon?: LucideIcon; variant?: 'primary' | 'secondary'; style?: StyleProp<ViewStyle>; haptic?: boolean };

export function Button({ label, icon: Icon, variant = 'primary', style, ...rest }: Props) {
  const primary = variant === 'primary';
  const fg = primary ? colors.onStrong : colors.ink;
  return (
    <PressableScale
      {...rest}
      style={[
        { height: 58, borderRadius: 21, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
          backgroundColor: primary ? colors.strong : colors.surface },
        shadow,
        style,
      ]}>
      {Icon ? <Icon size={19} color={fg} strokeWidth={2.3} /> : null}
      <AppText variant="label" numberOfLines={1} style={{ fontSize: 16, color: fg }}>{label}</AppText>
    </PressableScale>
  );
}

type IconButtonProps = { icon: LucideIcon; label: string; onPress?: () => void; bg?: string; color?: string; disabled?: boolean };

export function IconButton({ icon: Icon, label, onPress, bg = colors.surface, color = colors.ink, disabled }: IconButtonProps) {
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={6} scaleTo={0.9}>
      <View style={[{ width: 44, height: 44, borderRadius: 16, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, bg === colors.surface && shadow]}>
        <Icon size={21} color={color} strokeWidth={2.3} />
      </View>
    </PressableScale>
  );
}
