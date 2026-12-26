import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Flame, ScanBarcode, User } from 'lucide-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, interpolateColor, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, AppText, PressableScale } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { barCloth } from '@/components/barCloth';
import { DailyQuiz } from '@/components/DailyQuiz';
import { HomeRow } from '@/components/HomeRow';
import { MotionContext } from '@/components/motion';
import { PlateTable, useTableSize } from '@/components/PlateTable';
import { ProductShelf } from '@/components/ProductShelf';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { isFresh, useCooking } from '@/lib/cooking';
import { useNow } from '@/lib/now';
import { useTastes } from '@/lib/gouts';
import { streakOf, useHabits } from '@/lib/habits';
import { usePremium } from '@/lib/premium';
import { findRecipe, useCarnet } from '@/lib/recipes';
import { uniqueByProduct, useScans, useScanSync } from '@/lib/scans';
import { useSemaine, weekAhead } from '@/lib/semaine';
import { clothOf, tableOfTheDay } from '@/lib/table';
import { cloths, colors, fonts, radius } from '@/theme/theme';

/** La même nappe, en plus sombre : pour la barre d'onglets. */
const darker = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.68).toString(16).padStart(2, '0')).join('')}`;

/** L'accueil : une assiette sur sa nappe, le scanner, puis mélanger, le défi du jour et les derniers produits. */
export default function Home() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { compact } = useTableSize();
  const { profile } = useAuth();
  const { days } = useHabits();
  useScanSync();
  const scans = uniqueByProduct(useScans()).slice(0, 8);
  const carnet = useCarnet();
  const { premium, opens } = usePremium();
  const menu = useSemaine();
  const cooking = useCooking();
  const { fresh } = useFreshBadges();
  // Des goûts changés dans les réglages changent la table.
  useTastes();

  const now = useNow();
  const evening = now.getHours() >= 17 || now.getHours() < 6;
  const streak = streakOf(days, now);
  const inProgress = cooking && isFresh(cooking) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const planned = premium ? weekAhead(menu, carnet, now)[0].recipe : undefined;
  const recipes = tableOfTheDay(now, inProgress ?? planned, opens);
  const name = profile.first_name;

  // À l'ouverture, la table arrive en tournant.
  const pos = useSharedValue(reduced ? 0 : -1.4);
  const table = recipes.map((r) => r.id).join();
  useEffect(() => {
    // La table a changé (nouveau jour, plat prévu) : on repart du premier plat.
    pos.set(withSpring(0, { stiffness: 46, damping: 12.5, mass: 1 }));
  }, [pos, table]);

  const n = recipes.length;
  const steps = Array.from({ length: n + 1 }, (_, k) => k);
  const ground = steps.map((k) => cloths[clothOf(recipes[k % n])]);
  const bar = ground.map(darker);
  // `at` est lu par l'appelant : Reanimated ne suit pas une valeur lue dans une fonction imbriquée.
  const shade = (at: number, list: string[]) => {
    'worklet';
    const p = ((at % n) + n) % n;
    const f = p - Math.floor(p);
    return interpolateColor(Math.floor(p) + f * f * (3 - 2 * f), steps, list);
  };
  const cloth = useAnimatedStyle(() => ({ backgroundColor: shade(pos.get(), ground) }));
  useAnimatedReaction(() => shade(pos.get(), bar), (color) => barCloth.set(color));

  return (
    <MotionContext.Provider value={focused}>
      {focused ? <StatusBar style="light" /> : null}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, cloth]}>
          <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 12 }}>
            <Animated.View entering={FadeIn.duration(420)} style={{ height: 48, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <AppText accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flex: 1, fontFamily: fonts.heavy, fontSize: 18, lineHeight: 25 }}>{evening ? 'Bonsoir' : 'Bonjour'}{name ? ` ${name}` : ''}</AppText>
              <Me streak={streak} name={name} fresh={fresh.length} />
            </Animated.View>
            <View style={{ marginTop: 6 }}>
              <PlateTable recipes={recipes} pos={pos} first={inProgress ? 'en cours' : planned ? 'prévu' : undefined} evening={evening} />
            </View>
            <View style={{ paddingHorizontal: 20 }}>
              <Appear index={2} style={{ marginTop: compact ? 14 : 22, marginBottom: 14 }}><ScanBar /></Appear>
              <HomeRow title="Mélanger" text="Tes aliments deviennent un plat." label="Mélanger mes aliments pour trouver une recette" onPress={() => router.push('/melange')} first />
              <DailyQuiz />
              <View style={{ borderTopWidth: 1, borderColor: colors.outlineSoft, paddingTop: 20, gap: 2 }}>
                <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 26 }}>Tes derniers produits</AppText>
                {scans.length ? <ProductShelf scans={scans} /> : <AppText style={{ fontFamily: fonts.regular, opacity: 0.78, paddingBottom: 12 }}>Scanne un paquet{'\u00A0'}: il s’affichera ici, avec son verdict.</AppText>}
              </View>
            </View>
          </Animated.ScrollView>
        </Animated.View>
      </GestureHandlerRootView>
    </MotionContext.Provider>
  );
}

/** Série et profil dans un seul bouton. Un point vert dit qu'une médaille attend. */
function Me({ streak, name, fresh }: { streak: number; name: string | null; fresh: number }) {
  return (
    <PressableScale accessibilityLabel={['Mon profil', streak ? `${streak} jour${streak > 1 ? 's' : ''} actif${streak > 1 ? 's' : ''}` : null, fresh ? 'une médaille à ouvrir' : null].filter(Boolean).join(', ')} hitSlop={8} scaleTo={0.92} onPress={() => router.navigate('/profil')}
      style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {streak ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Flame size={17} color={colors.honey} fill={colors.honey} strokeWidth={2.2} />
          <AppText variant="label" maxFontSizeMultiplier={1.1} style={{ fontSize: 15, lineHeight: 21 }}>{streak} jour{streak > 1 ? 's' : ''}</AppText>
        </View>
      ) : null}
      <View style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: colors.outline, alignItems: 'center', justifyContent: 'center' }}>
        {name ? <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.black, fontSize: 17, lineHeight: 23 }}>{name.charAt(0).toUpperCase()}</AppText> : <User size={19} color={colors.ink} strokeWidth={2.2} />}
        {fresh ? <Animated.View entering={ZoomIn.delay(500).duration(260)} style={{ position: 'absolute', top: -2, right: -2, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.strong }} /> : null}
      </View>
    </PressableScale>
  );
}

/** Le geste principal de l'app, toujours visible sans défiler. */
function ScanBar() {
  const small = useWindowDimensions().width < 360;
  return (
    <PressableScale accessibilityLabel="Scanner un produit" onPress={() => router.navigate('/scan')} scaleTo={0.975}
      style={{ height: 76, borderRadius: radius.lg, backgroundColor: colors.strong, paddingHorizontal: small ? 16 : 20, gap: small ? 12 : 16, flexDirection: 'row', alignItems: 'center' }}>
      <ScanBarcode size={30} color={colors.onStrong} strokeWidth={2.1} />
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: small ? 17 : 19, lineHeight: 25, color: colors.onStrong }}>Scanner un produit</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.onStrong, opacity: 0.72 }}>{small ? 'Vegan ou pas\u00A0?' : 'Vegan ou pas, tout de suite'}</AppText>
      </View>
      <ArrowRight size={22} color={colors.onStrong} strokeWidth={2.4} />
    </PressableScale>
  );
}
