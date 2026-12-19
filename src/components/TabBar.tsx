import { Pressable, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, House, ScanBarcode, ShoppingCart, User, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/theme';

export const TAB_BAR_HEIGHT = 72;

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Accueil', icon: House },
  carnet: { label: 'Carnet', icon: BookOpen },
  scan: { label: 'Scanner', icon: ScanBarcode },
  courses: { label: 'Courses', icon: ShoppingCart },
  profil: { label: 'Profil', icon: User },
};

/** Barre d'onglets B+ : 4 onglets + bouton Scanner central noir. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom, paddingTop: 10, paddingHorizontal: 8,
        backgroundColor: 'rgba(255,255,255,0.97)', borderTopLeftRadius: 28, borderTopRightRadius: 28,
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start',
        shadowColor: colors.ink, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 12,
      }}>
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const onPress = () => {
          if (!focused) navigateToTab(route.key);
        };
        const Icon = tab.icon;
        if (route.name === 'scan') {
          return (
            <Pressable key={route.key} onPress={onPress} accessibilityRole="button" accessibilityLabel="Scanner un produit"
              style={({ pressed }) => ({ marginTop: -30, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
              <View style={{ width: 62, height: 62, borderRadius: 23, backgroundColor: colors.ink, borderWidth: 4, borderColor: colors.bg,
                alignItems: 'center', justifyContent: 'center', shadowColor: colors.ink, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
                <Icon size={26} color="#FFFFFF" strokeWidth={2.1} />
              </View>
            </Pressable>
          );
        }
        const c = focused ? colors.ink : colors.faint;
        return (
          <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}
            style={{ width: 62, alignItems: 'center', gap: 3 }}>
            <View style={{ width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.matcha : 'transparent' }}>
              <Icon size={21} color={c} strokeWidth={focused ? 2.2 : 1.9} />
            </View>
            <AppText variant="caption" style={{ fontSize: 11, color: c, fontFamily: focused ? 'Nunito_800ExtraBold' : 'Nunito_700Bold' }}>{tab.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
