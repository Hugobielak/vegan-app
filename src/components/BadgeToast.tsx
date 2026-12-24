import { useEffect } from 'react';
import { View } from 'react-native';
import { router, usePathname } from 'expo-router';
import Animated, { FadeOutUp, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PressableScale } from '@/components/ui';
import { useBadges } from '@/lib/badges';
import { unlockBadges, useHabits } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { colors, tones } from '@/theme/theme';

const SHOW_MS = 3600;

/** Bandeau « badge débloqué ». Il ne bloque rien : il passe, ou se touche pour voir la collection. */
export function BadgeToast() {
  const insets = useSafeAreaInsets();
  const { onboarded } = useHabits();
  // Sur une fiche, on laisse la place au verdict : le bandeau attend le retour.
  const quiet = /^\/(produit|recette|cuisine|idees)/.test(usePathname());
  const badge = useBadges().find((b) => b.reached && !b.earned);
  const id = onboarded && !quiet ? badge?.id : undefined;

  useEffect(() => {
    if (!id) return;
    const buzz = setTimeout(haptics.success, 1500);
    const hide = setTimeout(() => unlockBadges([id]), 1400 + SHOW_MS);
    return () => {
      clearTimeout(buzz);
      clearTimeout(hide);
    };
  }, [id]);

  if (!id || !badge) return null;
  const Icon = badge.icon;
  return (
    <Animated.View key={id} entering={SlideInUp.delay(1400).springify().damping(17)} exiting={FadeOutUp.duration(220)}
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}>
      <PressableScale accessibilityLabel={`Badge débloqué : ${badge.title}. Voir mes badges`}
        onPress={() => {
          unlockBadges([id]);
          router.navigate('/profil');
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingRight: 18, borderRadius: 26, backgroundColor: colors.ink, shadowColor: colors.ink, shadowOpacity: 0.28, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 18, backgroundColor: tones[badge.tone].bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={24} color={tones[badge.tone].fg} strokeWidth={2.4} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" style={{ color: colors.laser }}>Badge débloqué</AppText>
          <AppText variant="label" accessibilityLiveRegion="polite" style={{ fontSize: 16.5, lineHeight: 22, color: colors.white }}>{badge.title}</AppText>
        </View>
      </PressableScale>
    </Animated.View>
  );
}
