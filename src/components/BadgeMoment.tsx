import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { AppText, Button, PressableScale, Sheet } from '@/components/ui';
import { Confetti } from '@/components/Confetti';
import type { MedalId } from '@/components/Medal';
import { GOLD_AT, SpinMedal } from '@/components/SpinMedal';
import { useBadges, type BadgeState } from '@/lib/badges';
import { unlockBadges } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme/theme';

type Moment = { fresh: BadgeState[]; reveal: (id: MedalId) => void };
const BadgeContext = createContext<Moment>({ fresh: [], reveal: () => {} });

/** Les médailles gagnées mais pas encore découvertes, et de quoi en ouvrir une. */
export const useFreshBadges = () => useContext(BadgeContext);

/**
 * Une médaille gagnée ne coupe jamais la parole : elle attend sur l'accueil et dans le profil, et c'est la personne qui l'ouvre.
 * On ouvre celle qu'on a touchée, puis les autres une par une. Une médaille pas encore vue reste à ouvrir.
 */
export function BadgeMoment({ children }: { children: ReactNode }) {
  const fresh = useBadges().filter((b) => b.reached && !b.earned);
  const { height } = useWindowDimensions();
  const [queue, setQueue] = useState<BadgeState[]>([]);
  const size = height < 700 ? 168 : 210;
  const [main, ...others] = queue;

  const reveal = (id: MedalId) => {
    const first = fresh.find((b) => b.id === id);
    if (!first) return;
    haptics.tap();
    setQueue([first, ...fresh.filter((b) => b !== first)]);
  };
  const seen = () => { if (main) unlockBadges([main.id]); };
  const close = () => { seen(); setQueue([]); };
  const next = () => { seen(); setQueue(others); };

  return (
    <BadgeContext.Provider value={{ fresh, reveal }}>
      {children}
      <Sheet visible={!!main} onClose={close} label="Médaille gagnée" crown={main ? { size, node: <Reveal key={main.id} id={main.id} size={size} /> } : undefined}>
        {main ? (
          <View style={{ alignItems: 'center' }}>
            <AppText variant="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center', marginTop: 8 }}>{main.title}</AppText>
            <AppText numberOfLines={2} style={{ textAlign: 'center', marginTop: 6, color: colors.muted }}>{main.done}</AppText>
            <Button label={others.length ? 'Médaille suivante' : 'Continuer'} onPress={others.length ? next : close} style={{ alignSelf: 'stretch', marginTop: 28 }} />
            <PressableScale hitSlop={8} onPress={() => { close(); router.navigate('/profil'); }} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 20, marginTop: 4 }}>
              <AppText variant="label" style={{ color: colors.green }}>Voir ma collection</AppText>
            </PressableScale>
          </View>
        ) : null}
      </Sheet>
    </BadgeContext.Provider>
  );
}

/** La médaille passe de l'argile à l'or, et les confettis partent de derrière elle au même instant. */
function Reveal({ id, size }: { id: MedalId; size: number }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const buzz = setTimeout(haptics.success, reduced ? 0 : GOLD_AT);
    return () => clearTimeout(buzz);
  }, [reduced]);
  return (
    <View>
      <Confetti delay={GOLD_AT} fall={220} />
      <SpinMedal id={id} won size={size} reveal />
    </View>
  );
}
