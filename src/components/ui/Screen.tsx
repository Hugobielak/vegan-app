import { ScrollView, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/theme';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';

/** Écran défilant au fond crème, qui laisse la place à la barre d'onglets. */
export function Screen({ children, style }: ViewProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 18 }, style]}>
        {children}
      </ScrollView>
    </View>
  );
}
