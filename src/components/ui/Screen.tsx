import { useIsFocused } from 'expo-router';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/theme';
import { MotionContext } from '@/components/motion';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';

/** À moins de deux écrans du bas, on prépare la suite : elle est là avant que le doigt n'y arrive. */
const nearEnd = ({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent) => contentOffset.y + layoutMeasurement.height * 3 > contentSize.height;

/** Écran défilant au fond crème, qui laisse la place à la barre d'onglets. `onNearEnd` sert aux longues listes. */
export function Screen({ children, style, onNearEnd }: ViewProps & { onNearEnd?: () => void }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <MotionContext.Provider value={focused}>
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={100}
        onScroll={onNearEnd ? (e: NativeSyntheticEvent<NativeScrollEvent>) => { if (nearEnd(e.nativeEvent)) onNearEnd(); } : undefined}
        contentContainerStyle={[{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 18 }, style]}>
        {children}
      </ScrollView>
    </View>
    </MotionContext.Provider>
  );
}
