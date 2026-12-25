import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Sheet } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { getTastes } from '@/lib/gouts';
import { haptics } from '@/lib/haptics';
import { openPrivacy } from '@/lib/legal';
import { buyPremium, MONTHLY_PRICE, PRICES, SIMULATED_PURCHASE, SUGGESTED_PRICE, usePremium } from '@/lib/premium';
import { askTrialReminder, scheduleTrialReminder, trialReminderSupported } from '@/lib/trial';
import { colors } from '@/theme/theme';
import Accueil from './Accueil';
import { PLATS, REGIMES } from './plats';
import type { Depart, Lien, Periode, Reponses, Teinte, Vibration } from './scenes';

const euros = (n: number) => `${n.toFixed(2).replace('.', ',')}\u00A0€`;
/** Si l'accueil n'est toujours pas là après ce délai, on propose d'entrer sans elle. */
const PATIENCE_MS = 12000;
/** Le choix « Libre » : assez pour toutes les recettes. */
export const NO_LIMIT = 90;
const LIENS: Record<Exclude<Lien, 'confidentialite'>, { title: string; text: string }> = {
  conditions: { title: 'Conditions', text: 'Le texte sera ajouté avant la publication.' },
  restaurer: { title: 'Restaurer un achat', text: 'Ça marchera avec les vrais achats. Dans cette version de test, il n’y a rien à restaurer.' },
};

type Props = {
  depart: Depart;
  /** `reponses` est vide si elle n'est pas allée au bout. */
  onFin: (recette: string | null, reponses?: Reponses) => void;
};

/** L'accueil et le paywall partagent les mêmes écrans. Ici, le côté natif : achat, vibrations et issue de secours. */
export function Parcours({ depart, onFin }: Props) {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [late, setLate] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [period, setPeriod] = useState<Periode>('an');
  const [link, setLink] = useState<keyof typeof LIENS | null>(null);
  const [tint, setTint] = useState<Teinte>(depart === 'paywall' ? 'clair' : 'sombre');
  const { profile } = useAuth();
  const { premium } = usePremium();
  const tastes = getTastes();
  // Au premier lancement, le parcours pose ses propres réglages de départ.
  const known = {
    nom: profile.first_name ?? '',
    table: depart === 'paywall' ? profile.household_size : 2,
    minutes: depart === 'paywall' ? tastes.minutes ?? NO_LIMIT : 30,
    evite: tastes.avoid,
    budget: profile.budget_per_meal,
    aime: tastes.likes,
  };
  const wantsReminder = useRef(false);
  const answer = useRef<((paid: boolean) => void) | null>(null);

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setLate(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  function close(paid: boolean) {
    if (paid && price !== null) {
      buyPremium(price);
      // Rien n'est payé dans la version de test : pas de fausse alerte dans 5 jours.
      if (wantsReminder.current && !SIMULATED_PURCHASE) void scheduleTrialReminder();
    }
    setPrice(null);
    answer.current?.(paid);
    answer.current = null;
  }
  const vibre = async (genre: Vibration) => {
    if (genre === 'succes') haptics.success();
    else if (genre === 'fort') haptics.strong();
    else haptics.select();
  };

  return (
    <View style={{ flex: 1, backgroundColor: depart === 'paywall' ? colors.broth : colors.greenBg }}>
      <StatusBar style={tint === 'clair' ? 'dark' : 'light'} />
      <Accueil
        depart={depart}
        marges={{ haut: insets.top, bas: insets.bottom }}
        premium={premium}
        plats={PLATS}
        recettes={REGIMES.length}
        regimes={REGIMES}
        reponses={known}
        prix={PRICES}
        prixConseille={SUGGESTED_PRICE}
        mensuel={MONTHLY_PRICE}
        pret={async () => setReady(true)}
        teinte={async (next) => setTint(next)}
        vibre={vibre}
        acheter={(chosen, periode) => new Promise<boolean>((resolve) => {
          answer.current = resolve;
          setPeriod(periode);
          setPrice(chosen);
        })}
        rappels={trialReminderSupported}
        rappel={async (veut) => {
          wantsReminder.current = veut && (await askTrialReminder());
          return wantsReminder.current;
        }}
        loi={async (lien) => (lien === 'confidentialite' ? void openPrivacy() : setLink(lien))}
        fin={async (recette, reponses) => onFin(recette, reponses)}
        fermer={async () => onFin(null)}
        dom={{ scrollEnabled: false, bounces: false, contentInsetAdjustmentBehavior: 'never', style: { flex: 1 } }}
      />

      {late && !ready ? (
        <Animated.View entering={FadeIn} style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24, gap: 12 }}>
          <AppText variant="label" style={{ textAlign: 'center' }}>L’animation met du temps à s’ouvrir.</AppText>
          <Button label="Entrer dans l’app" onPress={() => onFin(null)} />
        </Animated.View>
      ) : null}

      <Sheet visible={price !== null} onClose={() => close(false)} label="Achat simulé">
        <AppText variant="title" accessibilityRole="header">Achat simulé</AppText>
        <AppText style={{ marginTop: 8, color: colors.muted }}>
          {`Version de test\u00A0: tu ne paies rien et aucun rappel ne sera envoyé. Dans la vraie app, le téléphone demanderait ici de confirmer 7 jours gratuits, puis ${euros(price ?? SUGGESTED_PRICE)} par ${period}.`}
        </AppText>
        <View style={{ gap: 10, marginTop: 24 }}>
          <Button label="Simuler l’achat" onPress={() => close(true)} />
          <Button label="Annuler" variant="secondary" onPress={() => close(false)} />
        </View>
      </Sheet>
      <Sheet visible={!!link} onClose={() => setLink(null)} label={link ? LIENS[link].title : 'Information'}>
        {link ? (
          <>
            <AppText variant="title" accessibilityRole="header">{LIENS[link].title}</AppText>
            <AppText style={{ marginTop: 8, color: colors.muted }}>{LIENS[link].text}</AppText>
            <Button label="Fermer" onPress={() => setLink(null)} style={{ marginTop: 24 }} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
