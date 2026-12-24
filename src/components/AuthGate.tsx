import { View } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { AppText, Button, Card } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors } from '@/theme/theme';
import { supabaseConfigured } from '@/lib/supabase';

/** Affiché seulement si l'app n'a pas pu créer le compte invité. */
export function AuthGate({ error, onRetry, onOffline }: { error: string | null; onRetry: () => void; onOffline: () => void }) {
  const disabled = !!error && /anonymous/i.test(error);
  const hint = !supabaseConfigured
    ? 'Supabase n’est pas configuré (voir docs/supabase.md).'
    : disabled
      ? 'La connexion sans compte n’est pas activée dans Supabase (Authentication, « Allow anonymous sign-ins »).'
      : 'Vérifie ta connexion Internet, puis réessaie.';
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 18 }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Brocco mood="wow" size={130} playful />
        <AppText variant="title" style={{ textAlign: 'center' }}>Oups, pas de connexion</AppText>
      </View>
      <Card tone="butter">
        <AppText variant="caption" style={{ color: colors.butterInk }}>{hint}</AppText>
      </Card>
      <Button label="Réessayer" icon={RefreshCw} onPress={onRetry} />
      {supabaseConfigured ? <Button label="Continuer hors ligne" variant="secondary" onPress={onOffline} /> : null}
    </View>
  );
}
