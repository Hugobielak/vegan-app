import { useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { CloudUpload, Minus, Plus } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, Chip, IconButton, ProgressBar, Screen, Segmented, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors, fonts, tones, type Tone } from '@/theme/theme';
import { useAuth } from '@/lib/auth';
import { remaining, useCourses } from '@/lib/courses';
import { useBadges, type BadgeState } from '@/lib/badges';
import { useHabits } from '@/lib/habits';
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
  const scans = useScans();
  const courses = useCourses();
  const badges = useBadges();
  // null = pas modifié : on affiche la valeur enregistrée.
  const [draftName, setDraftName] = useState<string | null>(null);
  const firstName = draftName ?? profile.first_name ?? '';

  const household = profile.household_size;

  const products = uniqueByProduct(scans);
  const stats: { value: number; label: string; tone: Tone }[] = [
    { value: products.length, label: products.length > 1 ? 'Produits vérifiés' : 'Produit vérifié', tone: 'rose' },
    { value: products.filter((s) => s.verdict === 'vegan').length, label: '100 % vegan', tone: 'matcha' },
    { value: remaining(courses), label: 'À acheter', tone: 'butter' },
  ];

  return (
    <Screen>
      <Appear style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 70, height: 70, borderRadius: 24, backgroundColor: colors.lav, alignItems: 'center', justifyContent: 'center' }}>
          {profile.first_name ? (
            <AppText style={{ fontFamily: fonts.black, fontSize: 28, lineHeight: 36, color: colors.lavInk }}>{profile.first_name.charAt(0).toUpperCase()}</AppText>
          ) : (
            <Brocco mood="wave" size={52} label="" />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title" numberOfLines={1}>{profile.first_name ?? 'Mon profil'}</AppText>
          <AppText variant="caption">{DIETS.find((d) => d.value === profile.diet)?.label} · {household} personne{household > 1 ? 's' : ''}</AppText>
        </View>
        {profile.premium ? <Chip label="Premium" tone="butter" /> : null}
      </Appear>

      <Appear index={1} style={{ flexDirection: 'row', gap: 10 }}>
        {stats.map((s) => (
          <View key={s.label} style={{ flex: 1, borderRadius: 24, padding: 13, backgroundColor: tones[s.tone].bg }}>
            <AppText variant="title" style={{ fontSize: 26, lineHeight: 34 }}>{s.value}</AppText>
            <AppText variant="caption" style={{ fontSize: 12, lineHeight: 16, color: tones[s.tone].fg }}>{s.label}</AppText>
          </View>
        ))}
      </Appear>

      <Appear index={2}>
        <Card style={{ gap: 20, padding: 18 }}>
          <TextField
            flat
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
              <IconButton icon={Minus} label="Une personne de moins" bg={colors.bg} disabled={household <= 1} onPress={() => updateProfile({ household_size: household - 1 })} />
              <Animated.View key={household} entering={ZoomIn.duration(180)} style={{ minWidth: 28 }}>
                <AppText variant="h2" style={{ textAlign: 'center' }}>{household}</AppText>
              </Animated.View>
              <IconButton icon={Plus} label="Une personne de plus" bg={colors.bg} disabled={household >= 12} onPress={() => updateProfile({ household_size: household + 1 })} />
            </View>
          </View>
        </Card>
      </Appear>

      <Appear index={3}>
        <Card style={{ gap: 14, padding: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <AppText variant="h2" style={{ fontSize: 19 }}>Mes badges</AppText>
            <AppText variant="caption">{badges.filter((b) => b.earned).length} sur {badges.length}</AppText>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 }}>
            {badges.map((b) => <BadgeTile key={b.id} badge={b} />)}
          </View>
        </Card>
      </Appear>

      {remindersSupported ? <Appear index={4}><ReminderCard /></Appear> : null}

      <Appear index={5}>
        <Card tone="lav" style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' }}>
            <CloudUpload size={21} color={colors.lavInk} strokeWidth={2.3} />
          </View>
          <AppText variant="caption" style={{ flex: 1, color: colors.lavInk }}>
            Bientôt{'\u00A0'}: sauvegarde avec Apple ou Google, pour tout retrouver sur un autre téléphone.
          </AppText>
        </Card>
      </Appear>
    </Screen>
  );
}

function BadgeTile({ badge: b }: { badge: BadgeState }) {
  const Icon = b.icon;
  const status = b.earned ? 'gagné' : `${b.value} sur ${b.goal}`;
  return (
    <View accessible accessibilityLabel={`${b.title}, ${b.how}, ${status}`} style={{ width: '33.33%', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
      <View style={{ width: 60, height: 60, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: b.earned ? tones[b.tone].bg : colors.bg }}>
        <Icon size={27} color={b.earned ? tones[b.tone].fg : colors.faint} strokeWidth={b.earned ? 2.4 : 1.8} />
      </View>
      <AppText variant="label" numberOfLines={1} style={{ fontSize: 13, color: b.earned ? colors.ink : colors.muted }}>{b.title}</AppText>
      {b.earned || b.goal === 1 ? (
        <AppText variant="caption" style={{ fontSize: 11, lineHeight: 14, textAlign: 'center' }}>{b.earned ? 'Gagné' : b.how}</AppText>
      ) : (
        <View style={{ alignSelf: 'stretch', paddingHorizontal: 12, gap: 3 }}>
          <ProgressBar value={b.value / b.goal} track={colors.line} />
          <AppText variant="caption" style={{ fontSize: 11, lineHeight: 14, textAlign: 'center' }}>{b.value} / {b.goal}</AppText>
        </View>
      )}
    </View>
  );
}

function ReminderCard() {
  const { reminder } = useHabits();
  const [refused, setRefused] = useState(false);
  const turnOn = async (time: string) => setRefused(!(await enableReminder(time)));
  return (
    <Card style={{ gap: 14, padding: 18 }}>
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
    </Card>
  );
}
