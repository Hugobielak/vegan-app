import { Pressable, View, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from './AppText';
import { colors, shadow } from '@/theme/theme';

type Props = PressableProps & { label: string; icon?: LucideIcon; variant?: 'primary' | 'secondary' };

export function Button({ label, icon: Icon, variant = 'primary', style, ...rest }: Props) {
  const primary = variant === 'primary';
  const fg = primary ? '#FFFFFF' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={(s) => [
        { height: 58, borderRadius: 21, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
          backgroundColor: primary ? colors.ink : colors.surface, transform: [{ scale: s.pressed ? 0.97 : 1 }] },
        !primary && shadow,
        typeof style === 'function' ? style(s) : style,
      ]}>
      {Icon ? <Icon size={19} color={fg} strokeWidth={2.3} /> : null}
      <AppText variant="label" style={{ fontSize: 16, color: fg }}>{label}</AppText>
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress, bg = colors.surface }: { icon: LucideIcon; label: string; onPress?: () => void; bg?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <View style={[{ width: 44, height: 44, borderRadius: 16, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, bg === colors.surface && shadow]}>
        <Icon size={21} color={colors.ink} strokeWidth={2.3} />
      </View>
    </Pressable>
  );
}
