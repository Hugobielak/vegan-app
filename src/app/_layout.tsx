import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import {
  useFonts,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { colors } from '@/theme/theme';
import { AuthProvider } from '@/lib/auth';
import { AppText, Button } from '@/components/ui';
import { BadgeMoment } from '@/components/BadgeMoment';
import { useHabits } from '@/lib/habits';
import { watchPremium } from '@/lib/premium';
import { LONGEST_WAIT, plateShown, usePlateShown } from '@/lib/ouverture';
import { syncReminders } from '@/lib/reminders';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 350 });

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootStack />
    </AuthProvider>
  );
}

function RootStack() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const { onboarded, reminder } = useHabits();
  // Une police qui ne charge pas ne doit pas bloquer l'app : on affiche alors la police du téléphone.
  const loaded = fontsLoaded || !!fontError;

  // L'écran de lancement attend la première assiette de l'accueil : elle est là dès qu'il part.
  const shown = usePlateShown();
  const open = loaded && (shown || !onboarded);
  useEffect(() => {
    if (open) SplashScreen.hideAsync();
  }, [open]);
  useEffect(() => {
    if (!loaded || !onboarded) return;
    const limit = setTimeout(plateShown, LONGEST_WAIT);
    return () => clearTimeout(limit);
  }, [loaded, onboarded]);

  useEffect(() => {
    void watchPremium();
  }, []);

  // Chaque ouverture repousse les rappels d'une semaine.
  useEffect(() => {
    if (reminder) void syncReminders();
  }, [reminder]);

  if (!loaded) return null;

  return (
    <BadgeMoment>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="bienvenue" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="produit/[ean]" options={{ animation: 'slide_from_bottom', animationDuration: 320 }} />
          <Stack.Screen name="recette/[id]" />
          <Stack.Screen name="recette/nouvelle" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="cuisine/[id]" options={{ animation: 'fade_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="melange" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="premium" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="semaine" />
          <Stack.Screen name="reglages" />
          <Stack.Screen name="idees" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
    </BadgeMoment>
  );
}

/** Filet de sécurité : une erreur imprévue affiche cette page au lieu de fermer l'app. Rien n'est effacé. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 10, padding: 24, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <AppText variant="display" accessibilityRole="header">Petit souci</AppText>
      <AppText style={{ color: colors.muted }}>Cette page n’a pas pu s’ouvrir. Tes recettes et tes courses sont toujours là.</AppText>
      <Button label="Revenir à l’app" onPress={() => void retry()} style={{ marginTop: 14 }} />
    </View>
  );
}
