import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  useFonts,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { colors } from '@/theme/theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { AuthGate } from '@/components/AuthGate';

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
  const { ready, session, authError, retry } = useAuth();
  const [offline, setOffline] = useState(false);
  // Une police qui ne charge pas ne doit pas bloquer l'app : on affiche alors la police du téléphone.
  const loaded = (fontsLoaded || !!fontError) && ready;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  if (!session && !offline) return <AuthGate error={authError} onRetry={retry} onOffline={() => setOffline(true)} />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="produit/[ean]" options={{ animation: 'slide_from_bottom', animationDuration: 320 }} />
        <Stack.Screen name="recette/[id]" />
        <Stack.Screen name="recette/nouvelle" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="cuisine/[id]" options={{ animation: 'fade_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="idees" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
      </Stack>
    </>
  );
}
