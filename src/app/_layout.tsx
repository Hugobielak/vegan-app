import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {
  useFonts,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { colors } from '@/theme/theme';
import { AuthProvider } from '@/lib/auth';
import { BadgeToast } from '@/components/BadgeToast';
import { useHabits } from '@/lib/habits';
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

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  // Chaque ouverture repousse les rappels d'une semaine.
  useEffect(() => {
    if (reminder) void syncReminders();
  }, [reminder]);

  if (!loaded) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="bienvenue" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="produit/[ean]" options={{ animation: 'slide_from_bottom', animationDuration: 320 }} />
        </Stack.Protected>
      </Stack>
      <BadgeToast />
    </>
  );
}
