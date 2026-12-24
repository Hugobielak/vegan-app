import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, House, ScanBarcode, ShoppingCart, Soup, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { remaining, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { colors, fonts, springs } from '@/theme/theme';

export const TAB_BAR_HEIGHT = 72;

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Accueil', icon: House },
  carnet: { label: 'Carnet', icon: BookOpen },
  scan: { label: 'Scanner', icon: ScanBarcode },
  courses: { label: 'Courses', icon: ShoppingCart },
};

function TabItem({ label, icon: Icon, focused, badge, onPress }: { label: string; icon: LucideIcon; focused: boolean; badge: number; onPress: () => void }) {
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    on.set(withSpring(focused ? 1 : 0, springs.soft));
  }, [focused, on]);
  const pill = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, on.get())), transform: [{ scaleX: interpolate(on.get(), [0, 1], [0.4, 1]) }] }));
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(on.get(), [0, 1], [1, 1.08]) }] }));
  const c = focused ? colors.ink : colors.faint;
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityLabel={badge > 0 ? `${label}, ${badge} à acheter` : label}
      aria-selected={focused} hitSlop={6} style={{ width: 62, alignItems: 'center', gap: 3 }}>
      <View style={{ width: 48, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 48, height: 30, borderRadius: 15, backgroundColor: colors.matcha }, pill]} />
        <Animated.View style={lift}>
          <Icon size={21} color={c} strokeWidth={focused ? 2.3 : 1.9} />
        </Animated.View>
        {badge > 0 ? (
          <View style={{ position: 'absolute', top: -3, right: 1, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}>
            <AppText maxFontSizeMultiplier={1} style={{ fontSize: 10, lineHeight: 13, color: colors.white, fontFamily: fonts.black }}>{badge > 99 ? '99' : badge}</AppText>
          </View>
        ) : null}
      </View>
      <AppText maxFontSizeMultiplier={1.1} style={{ fontSize: 11, lineHeight: 15, color: c, fontFamily: focused ? fonts.heavy : fonts.bold }}>{label}</AppText>
    </Pressable>
  );
}

/** Barre d'onglets B+ : 4 onglets + bouton Scanner central noir. « Mélanger » ouvre un plein écran ; le profil s'ouvre depuis l'accueil. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const toBuy = remaining(useCourses());
  return (
    <View
      style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom, paddingTop: 10, paddingHorizontal: 8,
        backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start',
        shadowColor: colors.ink, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 12,
      }}>
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const go = () => {
          if (!focused) navigateToTab(route.key);
        };
        if (route.name === 'scan') {
          return (
            <PressableScale key={route.key} onPress={go} accessibilityLabel="Scanner un produit" scaleTo={0.9} style={{ marginTop: -30 }}>
              <View style={{ width: 64, height: 64, borderRadius: 24, backgroundColor: colors.ink, borderWidth: 4, borderColor: colors.bg,
                alignItems: 'center', justifyContent: 'center', shadowColor: colors.ink, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
                <tab.icon size={26} color={focused ? colors.laser : colors.white} strokeWidth={2.1} />
              </View>
            </PressableScale>
          );
        }
        return (
          <TabItem key={route.key} label={tab.label} icon={tab.icon} focused={focused} badge={route.name === 'courses' ? toBuy : 0}
            onPress={() => {
              if (!focused) haptics.select();
              go();
            }} />
        );
      })}
      <TabItem label="Mélanger" icon={Soup} focused={false} badge={0} onPress={() => { haptics.select(); router.push('/melange'); }} />
    </View>
  );
}
