import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Sheet } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { getTastes } from '@/lib/gouts';
import { haptics } from '@/lib/haptics';
import { openPrivacy, openTerms } from '@/lib/legal';
import { SIMULATED_PURCHASE, trialOffered } from '@/lib/achats';
import { buyPremium, MONTHLY_PRICE, PRICES, restorePremium, simulatePurchase, SUGGESTED_PRICE, usePremium } from '@/lib/premium';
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
type Notice = { title: string; text: string };
const [STORE, ACCOUNT] = Platform.OS === 'android' ? ['Google Play', 'Google'] : ['L’App Store', 'Apple'];
const NOTICES = {
  pending: { title: 'Achat en attente', text: 'Il doit encore être approuvé. Premium s’ouvrira tout seul ensuite.' },
  failed: { title: 'L’achat n’a pas abouti', text: 'Vérifie ta connexion, puis réessaie. Si tu as déjà payé, touche Restaurer.' },
  unavailable: { title: 'Abonnement indisponible', text: `${STORE} ne le propose pas pour le moment. Réessaie plus tard.` },
  restored: { title: 'Premium est de retour', text: 'Ton abonnement est actif sur ce téléphone.' },
  nothing: { title: 'Rien à restaurer', text: `Aucun abonnement en cours avec ce compte ${ACCOUNT}.` },
  unknown: { title: 'Vérification impossible', text: 'Vérifie ta connexion, puis réessaie.' },
  simulated: { title: 'Restaurer un achat', text: 'Dans cette version de test, il n’y a rien à restaurer.' },
} satisfies Record<string, Notice>;

type Props = {
  depart: Depart;
  /** `reponses` est vide si elle n'est pas allée au bout. */
  onFin: (recette: string | null, reponses?: Reponses) => void;
};

/** La page web ne sait pas de façon sûre où s'arrête le clavier : c'est le téléphone qui le dit. */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

/** L'accueil et le paywall partagent les mêmes écrans. Ici, le côté natif : achat, vibrations et issue de secours. */
export function Parcours({ depart, onFin }: Props) {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [late, setLate] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [period, setPeriod] = useState<Periode>('an');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tint, setTint] = useState<Teinte>(depart === 'paywall' ? 'clair' : 'sombre');
  const keyboard = useKeyboardHeight();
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
      // Rien n'est payé dans la version de test : pas de rappel, ce serait une fausse alerte.
      simulatePurchase(price);
    }
    setPrice(null);
    answer.current?.(paid);
    answer.current = null;
  }
  function simulate(chosen: number, periode: Periode) {
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
      setPeriod(periode);
      setPrice(chosen);
    });
  }
  async function buy(chosen: number) {
    const outcome = await buyPremium(chosen);
    if (outcome.status === 'paid') {
      if (wantsReminder.current && outcome.access.trial) void scheduleTrialReminder();
      return true;
    }
    // Annuler est un choix, pas une erreur : on ne dit rien.
    if (outcome.status !== 'cancelled') setNotice(NOTICES[outcome.status]);
    return false;
  }
  async function openLink(lien: Lien) {
    if (lien === 'confidentialite') return void openPrivacy();
    if (lien === 'conditions') return void openTerms();
    if (SIMULATED_PURCHASE) return setNotice(NOTICES.simulated);
    const found = await restorePremium();
    setNotice(found === null ? NOTICES.unknown : found ? NOTICES.restored : NOTICES.nothing);
  }
  function closeNotice() {
    const done = notice === NOTICES.restored;
    setNotice(null);
    // L'abonnement est retrouvé : le paywall n'a plus de raison d'être.
    if (done && depart === 'paywall') onFin(null);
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
        clavier={keyboard}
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
        essaiOffert={trialOffered}
        acheter={SIMULATED_PURCHASE ? simulate : buy}
        rappels={trialReminderSupported}
        rappel={async (veut) => {
          wantsReminder.current = veut && (await askTrialReminder());
          return wantsReminder.current;
        }}
        loi={openLink}
        fin={async (recette, reponses) => onFin(recette, reponses)}
        fermer={async () => onFin(null)}
        dom={{ scrollEnabled: false, bounces: false, contentInsetAdjustmentBehavior: 'never', hideKeyboardAccessoryView: true, style: { flex: 1 } }}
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
      <Sheet visible={!!notice} onClose={closeNotice} label={notice?.title ?? 'Information'}>
        {notice ? (
          <>
            <AppText variant="title" accessibilityRole="header">{notice.title}</AppText>
            <AppText style={{ marginTop: 8, color: colors.muted }}>{notice.text}</AppText>
            <Button label="Fermer" onPress={closeNotice} style={{ marginTop: 24 }} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
