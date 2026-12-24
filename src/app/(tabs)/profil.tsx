import { useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Minus, Plus } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Appear, AppText, Button, IconButton, PressableScale, ProgressBar, Screen, Segmented, Sheet, TextField } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { Brocco } from '@/components/Brocco';
import { Medal } from '@/components/Medal';
import { ProductShelf } from '@/components/ProductShelf';
import { SCENES } from '@/components/Scene';
import { ShareSheet, StoryBrocco } from '@/components/ShareSheet';
import { SpinMedal } from '@/components/SpinMedal';
import { Week } from '@/components/Week';
import { colors } from '@/theme/theme';
import { useAuth } from '@/lib/auth';
import { openPrivacy } from '@/lib/legal';
import { cancelPremium, usePremium } from '@/lib/premium';
import { useCarnet } from '@/lib/recipes';
import { useBadges, type BadgeState } from '@/lib/badges';
import { replayOnboarding, useHabits } from '@/lib/habits';
import { disableReminder, enableReminder, REMINDER_TIMES, remindersSupported } from '@/lib/reminders';
import { uniqueByProduct, useScans } from '@/lib/scans';
import type { Diet } from '@/lib/database.types';

const DIETS: { value: Diet; label: string }[] = [
  { value: 'vegan', label: 'Vegan' },
  { value: 'vegetarien', label: 'Végétarien' },
  { value: 'flexitarien', label: 'Flexitarien' },
];

export default function Profil() {
  const { profile, updateProfile } = useAuth();
  const { premium, simulated } = usePremium();
  const scans = useScans();
  const carnet = useCarnet();
  const badges = useBadges();
  // null = pas modifié : on affiche la valeur enregistrée.
  const [draftName, setDraftName] = useState<string | null>(null);
  const firstName = draftName ?? profile.first_name ?? '';

  const household = profile.household_size;

  const products = uniqueByProduct(scans);
  const won = badges.filter((b) => b.earned).length;
  const { reveal } = useFreshBadges();
  const isNew = (b: BadgeState) => b.reached && !b.earned;
  const [detail, setDetail] = useState<BadgeState | null>(null);
  const [shared, setShared] = useState<BadgeState | null>(null);
  const stats = [
    { value: products.length, label: products.length > 1 ? 'produits vérifiés' : 'produit vérifié' },
    { value: products.filter((s) => s.verdict === 'vegan').length, label: '100 % vegan' },
    { value: carnet.saved.length, label: carnet.saved.length > 1 ? 'recettes gardées' : 'recette gardée' },
  ];

  return (
    <Screen style={{ gap: 36 }}>
      <View style={{ alignSelf: 'flex-start', marginBottom: -84, zIndex: 1 }}><IconButton icon={ArrowLeft} label="Revenir à l’accueil" onPress={() => router.navigate('/')} /></View>
      <Appear style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: -8 }}>
        <View style={{ flex: 1, paddingBottom: 12 }}>
          <AppText variant="label" style={{ color: colors.muted }}>{premium ? 'Membre Premium' : DIETS.find((d) => d.value === profile.diet)?.label}</AppText>
          <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{profile.first_name ?? 'Mon profil'}</AppText>
        </View>
        <Brocco mood="happy" size={112} label="" playful />
      </Appear>

      <Appear index={1} style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.hairline, paddingVertical: 18 }}>
        {stats.map((s, i) => (
          <View key={s.label} accessible style={{ flex: 1, paddingLeft: i ? 14 : 0, borderLeftWidth: i ? 1 : 0, borderColor: colors.hairline }}>
            <AppText variant="title" style={{ fontSize: 34, lineHeight: 40, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>{s.value}</AppText>
            <AppText variant="caption">{s.label}</AppText>
          </View>
        ))}
      </Appear>

      <Appear index={2}><Week /></Appear>

      <Appear index={3} style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>Ma collection</AppText>
          <AppText variant="label" style={{ color: colors.muted }}>{won} sur {badges.length}</AppText>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, marginHorizontal: -6 }}>
          {badges.map((b) => (
            <PressableScale key={b.id} accessibilityLabel={`${b.title}, ${b.how}, ${isNew(b) ? 'à découvrir' : b.earned ? 'gagnée' : `${b.value} sur ${b.goal}`}`} onPress={() => (isNew(b) ? reveal() : setDetail(b))} style={{ width: '33.33%', alignItems: 'center', gap: 6 }}>
              <Medal id={b.id} won={b.earned || isNew(b)} size={100} />
              {isNew(b) ? (
                <View style={{ position: 'absolute', top: 0, right: 8, height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: colors.green }}>
                  <AppText variant="caption" style={{ color: colors.white }}>À ouvrir</AppText>
                </View>
              ) : null}
              <AppText variant="label" numberOfLines={1} style={{ fontSize: 13.5, color: b.earned || isNew(b) ? colors.ink : colors.muted }}>{b.title}</AppText>
            </PressableScale>
          ))}
        </View>
      </Appear>

      {products.length ? (
        <Appear index={4} style={{ gap: 4 }}>
          <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>Mes derniers produits</AppText>
          <ProductShelf scans={products.slice(0, 12)} />
        </Appear>
      ) : null}

      <Appear index={5} style={{ gap: 24 }}>
        <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>Mes réglages</AppText>
        <TextField
          label="Prénom"
          value={firstName}
          onChangeText={setDraftName}
          placeholder="Ton prénom"
          autoComplete="given-name"
          returnKeyType="done"
          maxLength={30}
          onEndEditing={() => {
            if (firstName.trim() !== (profile.first_name ?? '')) updateProfile({ first_name: firstName.trim() || null });
            setDraftName(null);
          }}
        />
        <View style={{ gap: 8 }}>
          <AppText variant="label">Régime</AppText>
          <Segmented options={DIETS} value={profile.diet} onChange={(diet) => updateProfile({ diet })} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Taille du foyer</AppText>
            <AppText variant="caption">Pour adapter les portions</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconButton icon={Minus} label="Une personne de moins" disabled={household <= 1} onPress={() => updateProfile({ household_size: household - 1 })} />
            <Animated.View key={household} entering={FadeIn.duration(180)} style={{ minWidth: 34 }}>
              <AppText variant="h2" style={{ textAlign: 'center' }}>{household}</AppText>
            </Animated.View>
            <IconButton icon={Plus} label="Une personne de plus" disabled={household >= 12} onPress={() => updateProfile({ household_size: household + 1 })} />
          </View>
        </View>
        {remindersSupported ? <ReminderRow /> : null}
        {simulated ? <Button label="Arrêter le Premium de test" variant="secondary" onPress={cancelPremium} /> : premium ? null : <Button label="Passer Premium" onPress={() => router.push('/premium')} />}
        <Button label="Revoir l’accueil" variant="secondary" onPress={replayOnboarding} />
      </Appear>

      <View style={{ alignItems: 'center' }}>
        <AppText variant="caption" style={{ textAlign: 'center' }}>Tes données restent sur ce téléphone.</AppText>
        <PressableScale accessibilityRole="link" onPress={() => void openPrivacy()} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
          <AppText variant="label" style={{ color: colors.green }}>Politique de confidentialité</AppText>
        </PressableScale>
      </View>

      <Sheet visible={!!detail} onClose={() => setDetail(null)} label="Médaille" crown={detail ? { size: 190, node: <SpinMedal key={detail.id} id={detail.id} won={detail.earned} size={190} /> } : undefined}>
        {detail ? (
          <View style={{ alignItems: 'center' }}>
            <AppText variant="display" adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center', marginTop: 8 }}>{detail.title}</AppText>
            <AppText style={{ textAlign: 'center', marginTop: 6, color: colors.muted }}>{detail.earned ? detail.done : `${detail.how}.`}</AppText>
            {!detail.earned && detail.goal > 1 ? (
              <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 24 }}>
                <ProgressBar value={detail.value / detail.goal} track={colors.line} label="Avancement" />
                <AppText variant="label" style={{ textAlign: 'center' }}>{detail.value} sur {detail.goal}</AppText>
              </View>
            ) : null}
            <Button label={detail.earned ? 'Partager ma médaille' : 'Fermer'} onPress={() => { if (detail.earned) setShared(detail); setDetail(null); }} style={{ alignSelf: 'stretch', marginTop: 28 }} />
          </View>
        ) : null}
      </Sheet>

      <ShareSheet visible={!!shared} onClose={() => setShared(null)} title="Partager ma médaille" signature="Gagné avec Brocco" scene={SCENES.inconnu} ink={colors.ink} headline={shared?.title ?? ''} name={shared?.done ?? ''}>
        {shared ? <View style={{ position: 'absolute', left: 14, top: 214 }}><Medal id={shared.id} won size={164} /></View> : null}
        <StoryBrocco mood="joy" left={150} />
      </ShareSheet>
    </Screen>
  );
}

function ReminderRow() {
  const { reminder } = useHabits();
  const [refused, setRefused] = useState(false);
  const turnOn = async (time: string) => setRefused(!(await enableReminder(time)));
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="label">Rappel du défi du jour</AppText>
          <AppText variant="caption">Un seul par jour, et rien si tu as déjà joué</AppText>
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
