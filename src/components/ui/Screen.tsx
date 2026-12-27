import { useRef } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/theme';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { ScreenMotion } from './ScreenMotion';

/** À moins de deux écrans du bas, on prépare la suite : elle est là avant que le doigt n'y arrive. */
const nearEnd = ({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent) => contentOffset.y + layoutMeasurement.height * 3 > contentSize.height;

/** Écran défilant, qui laisse la place à la barre d'onglets. `onNearEnd` sert aux longues listes, `onAway` met en pause ce qui bouge en haut une fois l'écran dépassé. */
export function Screen({ children, style, onNearEnd, onAway }: ViewProps & { onNearEnd?: () => void; onAway?: (away: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const past = useRef(false);
  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (onNearEnd && nearEnd(e)) onNearEnd();
    const away = e.contentOffset.y > e.layoutMeasurement.height * 0.9;
    if (away !== past.current) { past.current = away; onAway?.(away); }
  };
  return (
    <ScreenMotion>
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={100}
        onScroll={onNearEnd || onAway ? onScroll : undefined}
        contentContainerStyle={[{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 18 }, style]}>
        {children}
      </ScrollView>
    </View>
    </ScreenMotion>
  );
}
