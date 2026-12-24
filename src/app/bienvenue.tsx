import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Leaf, Milk, Salad, ScanBarcode, ShoppingCart, Sparkles, type LucideIcon } from 'lucide-react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, IconButton, PressableScale, ProgressBar, TextField } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { useAuth } from '@/lib/auth';
import type { Diet } from '@/lib/database.types';
import { finishOnboarding } from '@/lib/habits';
import { colors, radius, shadow, tones, type Tone } from '@/theme/theme';

const PROMISES: { icon: LucideIcon; tone: Tone; text: string }[] = [
  { icon: ScanBarcode, tone: 'butter', text: 'Scanne un produit, vois tout de suite s’il est vegan' },
  { icon: ShoppingCart, tone: 'matcha', text: 'Fais tes courses avec une liste rangée par rayon' },
  { icon: Sparkles, tone: 'lav', text: 'Apprends un truc utile par jour, en dix secondes' },
];
const DIETS: { value: Diet; icon: LucideIcon; tone: Tone; title: string; text: string }[] = [
  { value: 'vegan', icon: Leaf, tone: 'matcha', title: 'Vegan', text: 'Rien d’origine animale' },
  { value: 'vegetarien', icon: Milk, tone: 'butter', title: 'Végétarien', text: 'Je réduis les œufs et le lait' },
  { value: 'flexitarien', icon: Salad, tone: 'lav', title: 'Flexitarien', text: 'Je mange plus végétal, à mon rythme' },
];
const MOODS: BroccoMood[] = ['wave', 'happy', 'happy', 'joy'];

/** Premier lancement : quatre écrans courts, tout est facultatif, et on finit sur un vrai scan. */
export default function Bienvenue() {
  const insets = useSafeAreaInsets();
  const { profile, updateProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile.first_name ?? '');
  const [diet, setDiet] = useState<Diet | null>(null);
  const first = name.trim();

  function saveName() {
    if (first) updateProfile({ first_name: first });
    setStep(2);
  }
  function choose(value: Diet) {
    setDiet(value);
    updateProfile({ diet: value });
    setTimeout(() => setStep(3), 260);
  }
  function finish(href: '/scan' | '/') {
    finishOnboarding();
    // Laisse la navigation ouvrir les onglets avant d'y aller.
    if (href !== '/') setTimeout(() => router.navigate(href), 60);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, height: insets.top + 60, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {step > 0 ? <IconButton icon={ChevronLeft} label="Étape précédente" onPress={() => setStep(step - 1)} /> : null}
        <View style={{ flex: 1 }}><ProgressBar value={(step + 1) / 4} track={colors.line} label="Avancement" /></View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: insets.bottom + 24 }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, top: -8, backgroundColor: colors.matcha, opacity: 0.6 }} />
          <Brocco mood={MOODS[step]} size={step === 1 ? 130 : 168} label="Brocco" playful />
        </View>

        <Animated.View key={step} entering={FadeInRight.duration(300)} exiting={FadeOutLeft.duration(140)} style={{ flex: 1, paddingTop: 30, gap: 20 }}>
          {step === 0 ? (
            <>
              <Heading title={'Salut, moi c’est Brocco\u00A0!'} text="Je t’aide à manger vegan sans te prendre la tête." />
              <View style={{ gap: 14 }}>
                {PROMISES.map(({ icon: Icon, tone, text }) => (
                  <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: tones[tone].bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={21} color={tones[tone].fg} strokeWidth={2.3} />
                    </View>
                    <AppText variant="label" style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{text}</AppText>
                  </View>
                ))}
              </View>
              <Footer><Button label="C’est parti" onPress={() => setStep(1)} /></Footer>
            </>
          ) : step === 1 ? (
            <>
              <Heading title={'Comment tu t’appelles\u00A0?'} text="Juste pour te dire bonjour. Aucun compte à créer." />
              <TextField value={name} onChangeText={setName} placeholder="Ton prénom" accessibilityLabel="Ton prénom" autoComplete="given-name" maxLength={30} returnKeyType="next" onSubmitEditing={saveName} />
              <Footer><Button label={first ? 'Continuer' : 'Passer'} variant={first ? 'primary' : 'secondary'} onPress={saveName} /></Footer>
            </>
          ) : step === 2 ? (
            <>
              <Heading title={first ? `Tu manges comment, ${first}\u00A0?` : 'Tu manges comment\u00A0?'} text="Pas de jugement, tu peux changer quand tu veux." />
              <View style={{ gap: 10 }}>
                {DIETS.map(({ value, icon: Icon, tone, title, text }) => (
                  <PressableScale key={value} accessibilityRole="radio" aria-checked={diet === value} scaleTo={0.98} onPress={() => choose(value)}
                    style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 2.5, borderColor: diet === value ? colors.green : colors.surface }, shadow]}>
                    <View style={{ width: 48, height: 48, borderRadius: 17, backgroundColor: tones[tone].bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={23} color={tones[tone].fg} strokeWidth={2.3} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="label" style={{ fontSize: 16.5, lineHeight: 22 }}>{title}</AppText>
                      <AppText variant="caption">{text}</AppText>
                    </View>
                  </PressableScale>
                ))}
              </View>
            </>
          ) : (
            <>
              <Heading title={first ? `C’est prêt, ${first}\u00A0!` : 'C’est prêt\u00A0!'} text="Prends un paquet dans ton placard et vise le code-barres. Je te dis tout." />
              <Footer>
                <Button label="Scanner mon premier produit" icon={ScanBarcode} onPress={() => finish('/scan')} />
                <Button label="Découvrir l’app" variant="secondary" onPress={() => finish('/')} />
              </Footer>
            </>
          )}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="title" accessibilityRole="header" style={{ fontSize: 28, lineHeight: 35, textAlign: 'center' }}>{title}</AppText>
      <AppText style={{ textAlign: 'center', color: colors.muted }}>{text}</AppText>
    </View>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, justifyContent: 'flex-end', gap: 10, paddingTop: 12 }}>{children}</View>;
}
