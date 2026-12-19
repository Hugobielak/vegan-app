import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CloudUpload, Minus, Plus } from 'lucide-react-native';
import { AppText, Card, Chip, IconButton, Screen, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors } from '@/theme/theme';
import { useAuth } from '@/lib/auth';
import type { Diet } from '@/lib/database.types';

const DIETS: { value: Diet; label: string }[] = [
  { value: 'vegan', label: 'Vegan' },
  { value: 'vegetarien', label: 'Végétarien' },
  { value: 'flexitarien', label: 'Flexitarien' },
];

export default function Profil() {
  const { profile, updateProfile } = useAuth();
  // null = pas modifié : on affiche la valeur enregistrée.
  const [draftName, setDraftName] = useState<string | null>(null);
  const firstName = draftName ?? profile?.first_name ?? '';
  const [error, setError] = useState<string | null>(null);

  async function save(patch: Parameters<typeof updateProfile>[0]) {
    setError(await updateProfile(patch));
  }

  const household = profile?.household_size ?? 1;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Brocco mood="joy" size={64} label="" />
        <View style={{ flex: 1 }}>
          <AppText variant="title">{profile?.first_name ? `Salut ${profile.first_name}` : 'Profil'}</AppText>
          <AppText variant="caption">Tes réglages restent sur ce téléphone</AppText>
        </View>
        {profile?.premium ? <Chip label="Premium" tone="butter" /> : null}
      </View>

      <Card style={{ gap: 14 }}>
        <TextField
          label="Prénom"
          value={firstName}
          onChangeText={setDraftName}
          placeholder="Ton prénom"
          autoComplete="given-name"
          onEndEditing={async () => {
            if (firstName.trim() !== (profile?.first_name ?? '')) await save({ first_name: firstName.trim() || null });
            setDraftName(null);
          }}
        />

        <View style={{ gap: 8 }}>
          <AppText variant="label">Régime</AppText>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {DIETS.map((d) => (
              <Pressable key={d.value} accessibilityRole="button" accessibilityState={{ selected: profile?.diet === d.value }} onPress={() => save({ diet: d.value })}>
                <Chip label={d.label} tone={profile?.diet === d.value ? 'matcha' : 'surface'} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <AppText variant="label">Taille du foyer</AppText>
            <AppText variant="caption">Pour adapter les portions et les courses</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconButton icon={Minus} label="Une personne de moins" onPress={() => household > 1 && save({ household_size: household - 1 })} />
            <AppText variant="h2" style={{ minWidth: 22, textAlign: 'center' }}>{household}</AppText>
            <IconButton icon={Plus} label="Une personne de plus" onPress={() => household < 12 && save({ household_size: household + 1 })} />
          </View>
        </View>
      </Card>

      {error ? (
        <Card tone="rose">
          <AppText variant="caption" style={{ color: colors.roseInk }}>Impossible d’enregistrer. Réessaie dans un instant.</AppText>
        </Card>
      ) : null}

      <Card tone="lav" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <CloudUpload size={22} color={colors.lavInk} strokeWidth={2.3} />
        <AppText variant="caption" style={{ flex: 1, color: colors.lavInk }}>
          Bientôt : sauvegarde avec Apple ou Google, pour retrouver ton carnet sur un autre téléphone.
        </AppText>
      </Card>
    </Screen>
  );
}
