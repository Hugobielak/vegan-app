import { View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { colors, fonts, springs } from '@/theme/theme';

/** Une ligne de l'accueil, posée sur la nappe et séparée par un filet. */
export function HomeRow({ title, text, label, done, first, onPress }: { title: string; text: string; label: string; done?: boolean; /** Sans filet au-dessus. */ first?: boolean; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} scaleTo={0.98}
      style={{ minHeight: 80, paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderColor: colors.outlineSoft, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="h2" style={{ fontSize: 20, lineHeight: 26 }}>{title}</AppText>
        <AppText numberOfLines={1} style={{ fontFamily: fonts.regular, opacity: 0.78 }}>{text}</AppText>
      </View>
      {done ? (
        <Animated.View entering={ZoomIn.springify().damping(springs.pop.damping).stiffness(springs.pop.stiffness)}><Check size={22} color={colors.strong} strokeWidth={3} /></Animated.View>
      ) : <ChevronRight size={20} color={colors.ink} strokeWidth={2.3} />}
    </PressableScale>
  );
}
