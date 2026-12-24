import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { AppText, Button, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { Medal, type MedalId } from '@/components/Medal';
import { useBadges, type BadgeState } from '@/lib/badges';
import { unlockBadges } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme/theme';

type Moment = { fresh: BadgeState[]; reveal: () => void };
const BadgeContext = createContext<Moment>({ fresh: [], reveal: () => {} });

/** Les médailles gagnées mais pas encore découvertes, et de quoi ouvrir la fenêtre. */
export const useFreshBadges = () => useContext(BadgeContext);

/**
 * Une médaille gagnée ne coupe jamais la parole : elle attend sur l'accueil et dans le profil, et c'est la personne qui l'ouvre.
 * La fenêtre est calme : la médaille se retourne, et c'est tout.
 */
export function BadgeMoment({ children }: { children: ReactNode }) {
  const fresh = useBadges().filter((b) => b.reached && !b.earned);
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState<BadgeState[] | null>(null);
  const reveal = () => {
    if (!fresh.length) return;
    haptics.tap();
    setOpen(fresh);
  };

  const close = () => {
    if (open) unlockBadges(open.map((b) => b.id));
    setOpen(null);
  };

  // Le badge le plus difficile est à l'honneur, les autres l'accompagnent.
  const [main, ...others] = [...(open ?? [])].reverse();
  return (
    <BadgeContext.Provider value={{ fresh, reveal }}>
      {children}
    <Sheet visible={!!open} onClose={close} label="Badge gagné" crown={main ? { size: 34, node: <Brocco mood="proud" size={height < 700 ? 116 : 208} label="" /> } : undefined}>
      {main ? (
        <View style={{ alignItems: 'center' }}>
          <View><Flip id={main.id} /><Confetti delay={620} /></View>
          <Animated.View entering={FadeInDown.delay(420).duration(380)} style={{ alignItems: 'center', marginTop: 10 }}>
            <AppText variant="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center' }}>{main.title}</AppText>
            <AppText style={{ textAlign: 'center', marginTop: 6, color: colors.muted }}>{main.done}</AppText>
          </Animated.View>
          {others.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 18 }}>
              {others.slice(0, 3).map((b) => <Medal key={b.id} id={b.id} won size={52} />)}
              <AppText variant="label" style={{ marginLeft: 6 }}>{others.length > 1 ? `et ${others.length} autres médailles` : `et « ${others[0].title} »`}</AppText>
            </View>
          ) : null}
          <Button label="Continuer" onPress={close} style={{ alignSelf: 'stretch', marginTop: 28 }} />
          <PressableScale hitSlop={8} onPress={() => { close(); router.navigate('/profil'); }} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 20, marginTop: 4 }}>
            <AppText variant="label" style={{ color: colors.green }}>Voir ma collection</AppText>
          </PressableScale>
        </View>
      ) : null}
    </Sheet>
    </BadgeContext.Provider>
  );
}

/** La médaille arrive de dos et se retourne une seule fois, sans rebond. */
function Flip({ id }: { id: MedalId }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) t.set(withDelay(160, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
    const buzz = setTimeout(haptics.success, 620);
    return () => clearTimeout(buzz);
  }, [reduced, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${(1 - t.get()) * -270}deg` }, { scale: 0.72 + t.get() * 0.28 }] }));
  return <Animated.View style={style}><Medal id={id} won size={136} /></Animated.View>;
}
