import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText } from './AppText';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme/theme';

/** Un détail replié : une ligne à toucher, le contenu se déroule dessous. */
export function Fold({ title, hint, children, initiallyOpen = false, onOpen }: { title: string; hint?: string; children: ReactNode; initiallyOpen?: boolean; /** Appelé à l'ouverture, pour lancer une animation que l'on verra. */ onOpen?: () => void }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(initiallyOpen);
  const [height, setHeight] = useState(0);
  const t = useSharedValue(initiallyOpen ? 1 : 0);
  const body = useAnimatedStyle(() => ({ height: height * t.get(), opacity: t.get() }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.get() * 180}deg` }] }));
  return (
    <View>
      <Pressable accessibilityRole="button" aria-expanded={open} accessibilityLabel={hint ? `${title}, ${hint}` : title}
        onPress={() => {
          haptics.select();
          setOpen(!open);
          if (!open) onOpen?.();
          t.set(withTiming(open ? 0 : 1, { duration: reduced ? 1 : 300, easing: Easing.out(Easing.cubic) }));
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="h2" style={{ fontSize: 17, lineHeight: 23 }}>{title}</AppText>
          {hint ? <AppText variant="caption">{hint}</AppText> : null}
        </View>
        <Animated.View style={arrow}><ChevronDown size={21} color={colors.faint} strokeWidth={2.5} /></Animated.View>
      </Pressable>
      <Animated.View aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'} style={[{ overflow: 'hidden' }, body]}>
        <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>{children}</View>
      </Animated.View>
    </View>
  );
}
