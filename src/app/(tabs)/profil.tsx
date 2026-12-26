import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Settings } from 'lucide-react-native';
import { Appear, AppText, Button, IconButton, PressableScale, ProgressBar, Screen, Sheet, TextField } from '@/components/ui';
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
import { usePremium } from '@/lib/premium';
import { useCarnet } from '@/lib/recipes';
import { useBadges, type BadgeState } from '@/lib/badges';
import { uniqueByProduct, useScans } from '@/lib/scans';
import { DIETS } from '@/lib/diets';

export default function Profil() {
  const { profile, updateProfile } = useAuth();
  const { premium } = usePremium();
  const scans = useScans();
  const carnet = useCarnet();
  const badges = useBadges();
  const products = uniqueByProduct(scans);
  const won = badges.filter((b) => b.earned).length;
  const { reveal } = useFreshBadges();
  const isNew = (b: BadgeState) => b.reached && !b.earned;
  const [detail, setDetail] = useState<BadgeState | null>(null);
  const [shared, setShared] = useState<BadgeState | null>(null);
  // Le prénom en cours d'écriture ; null = fenêtre fermée.
  const [naming, setNaming] = useState<string | null>(null);
  const saveName = () => {
    updateProfile({ first_name: naming?.trim() || null });
    setNaming(null);
  };
  const stats = [
    { value: products.length, label: products.length > 1 ? 'produits' : 'produit' },
    { value: products.filter((s) => s.verdict === 'vegan').length, label: 'vegan' },
    { value: carnet.saved.length, label: carnet.saved.length > 1 ? 'recettes' : 'recette' },
  ];

  return (
    <Screen style={{ gap: 30 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton icon={ArrowLeft} label="Revenir à l’accueil" onPress={() => router.navigate('/')} />
        <IconButton icon={Settings} label="Mes réglages" onPress={() => router.push('/reglages')} />
      </View>
      <Appear style={{ alignItems: 'center', marginTop: -40 }}>
        <Brocco mood="happy" size={118} label="" playful />
        <PressableScale accessibilityLabel={profile.first_name ? `${profile.first_name}, changer de prénom` : 'Ajouter ton prénom'} onPress={() => setNaming(profile.first_name ?? '')} hitSlop={10} scaleTo={0.96}>
          <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center' }}>{profile.first_name ?? 'Ton prénom ?'}</AppText>
        </PressableScale>
        <AppText variant="label" style={{ color: colors.muted, marginTop: 4 }}>{premium ? 'Membre Premium' : DIETS.find((d) => d.value === profile.diet)?.label}</AppText>
      </Appear>

      <Appear index={1} style={{ flexDirection: 'row' }}>
        {stats.map((s) => (
          <View key={s.label} accessible style={{ flex: 1, alignItems: 'center' }}>
            <AppText variant="title" style={{ fontSize: 28, lineHeight: 36, letterSpacing: -1, fontVariant: ['tabular-nums'] }}>{s.value}</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>{s.label}</AppText>
          </View>
        ))}
      </Appear>

      <Appear index={2}><Week /></Appear>
      <NextMedal />

      <Appear index={3} style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 28 }}>Mes médailles</AppText>
          <AppText variant="label" style={{ color: colors.muted }}>{won} sur {badges.length}</AppText>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, marginHorizontal: -6 }}>
          {badges.map((b) => (
            <PressableScale key={b.id} accessibilityLabel={`${b.title}, ${b.how}, ${isNew(b) ? 'à découvrir' : b.earned ? 'gagnée' : `${b.value} sur ${b.goal}`}`} onPress={() => (isNew(b) ? reveal(b.id) : setDetail(b))} style={{ width: '33.33%', alignItems: 'center', gap: 6 }}>
              <Medal id={b.id} won={b.earned || isNew(b)} size={84} />
              {isNew(b) ? (
                <View style={{ position: 'absolute', top: 0, right: 8, height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: colors.greenBg }}>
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
          <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 28 }}>Mes derniers produits</AppText>
          <ProductShelf scans={products.slice(0, 12)} />
        </Appear>
      ) : null}

      {premium ? null : (
        <Appear index={5}><Button label="Passer Premium" onPress={() => router.push('/premium')} /></Appear>
      )}

      <Sheet visible={naming !== null} onClose={() => setNaming(null)} label="Ton prénom">
        <View style={{ gap: 18 }}>
          <AppText variant="display" accessibilityRole="header" style={{ fontSize: 32, lineHeight: 38 }}>Comment tu t’appelles{'\u00A0'}?</AppText>
          <TextField autoFocus value={naming ?? ''} onChangeText={setNaming} accessibilityLabel="Ton prénom" placeholder="Ton prénom" autoComplete="given-name" returnKeyType="done" maxLength={30} onSubmitEditing={saveName} />
          <Button label="Enregistrer" onPress={saveName} />
        </View>
      </Sheet>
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

      <ShareSheet visible={!!shared} onClose={() => setShared(null)} title="Partager ma médaille" signature="Gagné avec Vegato" scene={SCENES.inconnu} ink={colors.ink} headline={shared?.title ?? ''} name={shared?.done ?? ''}>
        {shared ? <View style={{ position: 'absolute', left: 14, top: 214 }}><Medal id={shared.id} won size={164} /></View> : null}
        <StoryBrocco mood="joy" left={150} />
      </ShareSheet>
    </Screen>
  );
}

/** La médaille à ouvrir s'il y en a une, sinon la plus proche, en une ligne : l'envie de revenir demain. */
function NextMedal() {
  const { fresh, reveal } = useFreshBadges();
  const next = useBadges().filter((b) => !b.earned && !b.reached).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
  if (fresh[0]) return (
    <Appear index={2}>
      <PressableScale accessibilityLabel={`Ouvrir ta nouvelle médaille, ${fresh[0].title}`} onPress={() => reveal(fresh[0].id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Medal id={fresh[0].id} won={false} size={56} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{fresh.length > 1 ? `${fresh.length} nouvelles médailles` : 'Nouvelle médaille'}</AppText>
          <AppText variant="caption">Touche pour la découvrir</AppText>
        </View>
        <View style={{ height: 34, borderRadius: 17, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.greenBg }}>
          <AppText variant="label" style={{ color: colors.white }}>Ouvrir</AppText>
        </View>
      </PressableScale>
    </Appear>
  );
  if (!next) return null;
  return (
    <Appear index={2} style={{ gap: 9 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
        <AppText variant="label" style={{ flex: 1 }}>Bientôt : {next.title}</AppText>
        {next.goal > 1 ? <AppText variant="caption">{next.value} sur {next.goal}</AppText> : null}
      </View>
      {next.goal > 1 ? <ProgressBar value={next.value / next.goal} track={colors.line} label="Avancement" /> : null}
      <AppText variant="caption">{next.how}</AppText>
    </Appear>
  );
}
