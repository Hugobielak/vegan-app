import { useState } from 'react';
import { View } from 'react-native';
import { CloudUpload, Minus, Plus } from 'lucide-react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Appear, AppText, Card, Chip, IconButton, Screen, Segmented, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors, fonts, tones, type Tone } from '@/theme/theme';
import { useAuth } from '@/lib/auth';
import { remaining, useCourses } from '@/lib/courses';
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
  // null = pas modifié : on affiche la valeur enregistrée.
  const [draftName, setDraftName] = useState<string | null>(null);
  const firstName = draftName ?? profile?.first_name ?? '';
  const [error, setError] = useState<string | null>(null);

  async function save(patch: Parameters<typeof updateProfile>[0]) {
    setError(await updateProfile(patch));
  }

  const household = profile?.household_size ?? 1;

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
          {profile?.first_name ? (
            <AppText style={{ fontFamily: fonts.black, fontSize: 28, lineHeight: 36, color: colors.lavInk }}>{profile.first_name.charAt(0).toUpperCase()}</AppText>
          ) : (
            <Brocco mood="wave" size={52} label="" />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title" numberOfLines={1}>{profile?.first_name ?? 'Mon profil'}</AppText>
          <AppText variant="caption">{DIETS.find((d) => d.value === profile?.diet)?.label ?? 'Vegan'} · {household} personne{household > 1 ? 's' : ''}</AppText>
        </View>
        {profile?.premium ? <Chip label="Premium" tone="butter" /> : null}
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
            onEndEditing={async () => {
              if (firstName.trim() !== (profile?.first_name ?? '')) await save({ first_name: firstName.trim() || null });
              setDraftName(null);
            }}
          />

          <View style={{ gap: 8 }}>
            <AppText variant="label">Régime</AppText>
            <Segmented options={DIETS} value={profile?.diet} onChange={(diet) => save({ diet })} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <AppText variant="label">Taille du foyer</AppText>
              <AppText variant="caption">Pour adapter les portions</AppText>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconButton icon={Minus} label="Une personne de moins" bg={colors.bg} disabled={household <= 1} onPress={() => save({ household_size: household - 1 })} />
              <Animated.View key={household} entering={ZoomIn.duration(180)} style={{ minWidth: 28 }}>
                <AppText variant="h2" style={{ textAlign: 'center' }}>{household}</AppText>
              </Animated.View>
              <IconButton icon={Plus} label="Une personne de plus" bg={colors.bg} disabled={household >= 12} onPress={() => save({ household_size: household + 1 })} />
            </View>
          </View>
        </Card>
      </Appear>

      {error ? (
        <Animated.View entering={FadeIn}>
          <Card tone="rose">
            <AppText variant="caption" accessibilityLiveRegion="polite" style={{ color: colors.roseInk }}>Impossible d’enregistrer. Vérifie ta connexion, puis réessaie.</AppText>
          </Card>
        </Animated.View>
      ) : null}

      <Appear index={3}>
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
