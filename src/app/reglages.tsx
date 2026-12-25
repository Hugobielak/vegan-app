import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, IconButton, PressableScale, Segmented, TextField } from '@/components/ui';
import { Stepper } from '@/components/recettes/Stepper';
import { useAuth } from '@/lib/auth';
import { DIETS } from '@/lib/diets';
import { replayOnboarding, useHabits } from '@/lib/habits';
import { openPrivacy, openTerms } from '@/lib/legal';
import { manageSubscription } from '@/lib/achats';
import { cancelSimulated, usePremium } from '@/lib/premium';
import { disableReminder, enableReminder, REMINDER_TIMES, remindersSupported } from '@/lib/reminders';
import { colors } from '@/theme/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

/** Les réglages, à part du profil : on y vient rarement, ils n'ont pas à prendre de place ailleurs. */
export default function Reglages() {
  const insets = useSafeAreaInsets();
  const { profile, updateProfile } = useAuth();
  const { premium, simulated } = usePremium();
  // null = pas modifié : on affiche la valeur enregistrée.
  const [draftName, setDraftName] = useState<string | null>(null);
  const firstName = draftName ?? profile.first_name ?? '';
  const household = profile.household_size;
  // Enregistré à chaque lettre : on peut quitter la page clavier ouvert sans rien perdre.
  const rename = (text: string) => {
    setDraftName(text);
    updateProfile({ first_name: text.trim() || null });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'android' ? 'height' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row' }}>
        <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: insets.bottom + 28 }}>
        <AppText variant="display" accessibilityRole="header" style={{ marginBottom: 22 }}>Réglages</AppText>
        <View style={{ gap: 18, marginBottom: 10 }}>
          <TextField value={firstName} onChangeText={rename} label="Prénom" placeholder="Ton prénom" autoComplete="given-name" returnKeyType="done" maxLength={16}
            onBlur={() => setDraftName(null)} />
          <View style={{ gap: 6 }}>
            <AppText variant="label">Régime</AppText>
            <Segmented options={DIETS} value={profile.diet} onChange={(diet) => updateProfile({ diet })} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 72 }}>
          <View style={{ flex: 1 }}>
            <AppText variant="label" style={{ fontSize: 15.5 }}>À table</AppText>
            <AppText variant="caption">Pour adapter les portions</AppText>
          </View>
          <Stepper value={household} onChange={(household_size) => updateProfile({ household_size })} label="Personnes à table" valueWidth={40} />
        </View>
        {remindersSupported ? <Line><ReminderRow /></Line> : null}
        {premium ? null : <Line><Go label="Passer Premium" onPress={() => router.push('/premium')} /></Line>}
        {simulated ? <Line><Go label="Arrêter le Premium de test" onPress={cancelSimulated} /></Line> : null}
        {premium && !simulated ? <Line><Go label="Gérer mon abonnement" onPress={() => void manageSubscription()} /></Line> : null}
        <Line><Go label="Revoir l’accueil" onPress={replayOnboarding} /></Line>
        <Line><Go label="Politique de confidentialité" link onPress={() => void openPrivacy()} /></Line>
        <Line><Go label="Conditions d’utilisation" link onPress={() => void openTerms()} /></Line>
        <Line><AppText variant="caption" style={{ paddingTop: 16 }}>Tes recettes et tes réponses restent sur ce téléphone. Seul l’abonnement est vérifié en ligne, avec un identifiant anonyme.</AppText></Line>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const Line = ({ children }: { children: ReactNode }) => <View style={{ borderTopWidth: 1, borderColor: colors.hairline }}>{children}</View>;

function Go({ label, onPress, link }: { label: string; onPress: () => void; link?: boolean }) {
  return (
    <PressableScale accessibilityRole={link ? 'link' : 'button'} onPress={onPress} scaleTo={0.985} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
      <AppText variant="label" style={{ flex: 1, fontSize: 15.5, lineHeight: 21 }}>{label}</AppText>
      <ChevronRight size={20} color={colors.faint} strokeWidth={2.4} />
    </PressableScale>
  );
}

function ReminderRow() {
  const { reminder } = useHabits();
  const [refused, setRefused] = useState(false);
  const turnOn = async (time: string) => setRefused(!(await enableReminder(time)));
  return (
    <View style={{ gap: 14, paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="label">Rappel du défi du jour</AppText>
          <AppText variant="caption">Un seul par jour</AppText>
        </View>
        <Switch accessibilityLabel="Rappel du défi du jour" value={!!reminder} trackColor={{ true: colors.green, false: colors.line }}
          onValueChange={(on) => void (on ? turnOn('18:30') : disableReminder())} />
      </View>
      {reminder ? <Segmented options={REMINDER_TIMES.map((t) => ({ value: t as string, label: t.replace(':', ' h ') }))} value={reminder} onChange={(t) => void turnOn(t)} /> : null}
      {refused ? (
        <View style={{ gap: 10 }}>
          <AppText variant="caption" style={{ color: colors.roseInk }}>Les notifications sont bloquées pour l’app.</AppText>
          <Button label="Ouvrir les réglages" variant="secondary" onPress={() => Linking.openSettings()} />
        </View>
      ) : null}
    </View>
  );
}
