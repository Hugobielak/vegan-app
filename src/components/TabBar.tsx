import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, House, ScanBarcode, ShoppingCart, Soup, type LucideIcon } from 'lucide-react-native';
import { barCloth } from '@/components/barCloth';
import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { remaining, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { colors, fonts, shadow, springs } from '@/theme/theme';

export const TAB_BAR_HEIGHT = 72;
const GLIDER = 26;

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Accueil', icon: House },
  carnet: { label: 'Carnet', icon: BookOpen },
  scan: { label: 'Scanner', icon: ScanBarcode },
  courses: { label: 'Courses', icon: ShoppingCart },
};

function TabItem({ label, icon: Icon, focused, badge, onPress, onPlace }: { label: string; icon: LucideIcon; focused: boolean; badge: number; onPress: () => void; onPlace?: (center: number) => void }) {
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    on.set(withSpring(focused ? 1 : 0, springs.soft));
  }, [focused, on]);
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: on.get() * -1 }, { scale: interpolate(on.get(), [0, 1], [1, 1.1]) }] }));
  const c = focused ? colors.ink : colors.muted;
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityLabel={badge > 0 ? `${label}, ${badge} à acheter` : label}
      aria-selected={focused} hitSlop={6} onLayout={onPlace ? (e) => onPlace(e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2) : undefined} style={{ width: 62, alignItems: 'center', gap: 3 }}>
      <View style={{ width: 48, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={lift}>
          <Icon size={21} color={c} strokeWidth={focused ? 2.3 : 1.9} />
        </Animated.View>
        {badge > 0 ? (
          <View style={{ position: 'absolute', top: -3, right: 1, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.greenBg, alignItems: 'center', justifyContent: 'center' }}>
            <AppText maxFontSizeMultiplier={1} style={{ fontSize: 10, lineHeight: 13, color: colors.white, fontFamily: fonts.black }}>{badge > 99 ? '99' : badge}</AppText>
          </View>
        ) : null}
      </View>
      <AppText maxFontSizeMultiplier={1.1} style={{ fontSize: 11, lineHeight: 15, color: c, fontFamily: focused ? fonts.heavy : fonts.bold }}>{label}</AppText>
    </Pressable>
  );
}

/** Un trait vert glisse d'un onglet à l'autre. */
function Glider({ x }: { x: number | undefined }) {
  const at = useSharedValue(x ?? 0);
  const seen = useSharedValue(x === undefined ? 0 : 1);
  useEffect(() => {
    if (x === undefined) return void seen.set(withTiming(0, { duration: 160 }));
    if (seen.get() < 0.05) at.set(x);
    else at.set(withSpring(x, springs.soft));
    seen.set(withTiming(1, { duration: 200 }));
  }, [at, seen, x]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateX: at.get() - GLIDER / 2 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: GLIDER, height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: colors.strong }, style]} />;
}

/** Barre d'onglets B+ : 4 onglets + bouton Scanner central noir. « Mélanger » ouvre un plein écran ; le profil s'ouvre depuis l'accueil. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const toBuy = remaining(useCourses());
  const [places, setPlaces] = useState<Record<string, number>>({});
  // Sur l'accueil, la barre prend la couleur de la nappe, en plus sombre.
  const home = useSharedValue(1);
  const atHome = state.routes[state.index]?.name === 'index';
  useEffect(() => {
    home.set(withTiming(atHome ? 1 : 0, { duration: 220 }));
  }, [atHome, home]);
  const cloth = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(home.get(), [0, 1], [colors.surface, barCloth.get()]) }));
  return (
    <Animated.View
      style={[{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom, paddingTop: 10, paddingHorizontal: 8,
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start',
        borderTopWidth: 1, borderColor: colors.hairline,
      }, cloth]}>
      <Glider x={places[state.routes[state.index]?.name]} />
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const go = () => {
          if (!focused) navigateToTab(route.key);
        };
        if (route.name === 'scan') {
          return (
            <PressableScale key={route.key} onPress={go} accessibilityLabel="Scanner un produit" scaleTo={0.9} style={{ marginTop: -22 }}>
              <View style={{ width: 60, height: 60, borderRadius: 22, backgroundColor: atHome ? colors.ink : colors.strong,
                alignItems: 'center', justifyContent: 'center', ...shadow }}>
                <tab.icon size={26} color={colors.onStrong} strokeWidth={2.1} />
              </View>
            </PressableScale>
          );
        }
        return (
          <TabItem key={route.key} label={tab.label} icon={tab.icon} focused={focused} badge={route.name === 'courses' ? toBuy : 0}
            onPlace={(x) => setPlaces((p) => (p[route.name] === x ? p : { ...p, [route.name]: x }))}
            onPress={() => {
              if (!focused) haptics.select();
              go();
            }} />
        );
      })}
      <TabItem label="Mélanger" icon={Soup} focused={false} badge={0} onPress={() => { haptics.select(); router.push('/melange'); }} />
    </Animated.View>
  );
}
