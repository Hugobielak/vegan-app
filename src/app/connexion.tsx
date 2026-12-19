import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mail } from 'lucide-react-native';
import { AppText, Button, Card, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors } from '@/theme/theme';
import { sendEmailCode, verifyEmailCode } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function frenchError(message: string) {
  if (/rate limit|security purposes/i.test(message)) return 'Trop de demandes. Réessaie dans une minute.';
  if (/expired|invalid/i.test(message)) return 'Ce code n’est pas bon ou a expiré.';
  return 'Une erreur est survenue. Vérifie ta connexion et réessaie.';
}

export default function Connexion() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanEmail = email.trim().toLowerCase();

  async function askCode() {
    if (!EMAIL_RE.test(cleanEmail)) return setError('Cette adresse e-mail ne semble pas valide.');
    setBusy(true);
    setError(null);
    const err = await sendEmailCode(cleanEmail);
    setBusy(false);
    if (err) return setError(frenchError(err));
    setStep('code');
  }

  async function checkCode() {
    setBusy(true);
    setError(null);
    const err = await verifyEmailCode(cleanEmail, code.trim());
    setBusy(false);
    if (err) setError(frenchError(err));
    // En cas de succès, la session change et le routeur ouvre les onglets.
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, gap: 18 }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Brocco mood={step === 'email' ? 'wave' : 'joy'} size={120} />
          <AppText variant="title" style={{ textAlign: 'center' }}>
            {step === 'email' ? 'Bienvenue !' : 'Regarde tes e-mails'}
          </AppText>
          <AppText variant="body" style={{ textAlign: 'center', color: colors.muted }}>
            {step === 'email'
              ? 'Entre ton e-mail, on t’envoie un code pour te connecter. Pas de mot de passe à retenir.'
              : `On a envoyé un code à 6 chiffres à ${cleanEmail}.`}
          </AppText>
        </View>

        {!supabaseConfigured ? (
          <Card tone="butter">
            <AppText variant="caption" style={{ color: colors.butterInk }}>
              Supabase n’est pas encore configuré : remplis .env.local (voir docs/supabase.md).
            </AppText>
          </Card>
        ) : null}

        {step === 'email' ? (
          <>
            <TextField
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.fr"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={askCode}
            />
            <Button label={busy ? 'Envoi…' : 'Recevoir mon code'} icon={Mail} onPress={askCode} disabled={busy} />
          </>
        ) : (
          <>
            <TextField
              label="Code"
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              style={{ letterSpacing: 6, fontSize: 22, textAlign: 'center' }}
            />
            <Button label={busy ? 'Vérification…' : 'Valider'} onPress={checkCode} disabled={busy || code.length < 6} />
            <Button label="Changer d’e-mail" variant="secondary" onPress={() => { setStep('email'); setCode(''); setError(null); }} />
          </>
        )}

        {error ? (
          <Card tone="rose">
            <AppText variant="caption" style={{ color: colors.roseInk }}>{error}</AppText>
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
