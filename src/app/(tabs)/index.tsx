import { useContext, useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Barcode, Flame, Scan, User } from 'lucide-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, FadeIn, interpolateColor, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, AppText, PressableScale, ScreenMotion } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { barCloth } from '@/components/barCloth';
import { DailyQuiz } from '@/components/DailyQuiz';
import { HomeTile, type TilePhoto } from '@/components/HomeTile';
import { MotionContext } from '@/components/motion';
import { PlateTable, useTableSize } from '@/components/PlateTable';
import { ProductShelf } from '@/components/ProductShelf';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { isFresh, useCooking } from '@/lib/cooking';
import { useNow } from '@/lib/now';
import { useTastes } from '@/lib/gouts';
import { usePlateShown } from '@/lib/ouverture';
import { streakOf, useHabits } from '@/lib/habits';
import { usePremium } from '@/lib/premium';
import { findRecipe, useCarnet, type Recipe } from '@/lib/recipes';
import { uniqueByProduct, useScans, useScanSync } from '@/lib/scans';
import { useSemaine, weekAhead } from '@/lib/semaine';
import { clothOf, tableOfTheDay } from '@/lib/table';
import { cloths, colors, fonts, radius } from '@/theme/theme';

const STONE = require('../../../assets/images/table/table.webp');
/** La lumière commence un peu plus haut que l'écran, pour l'élan du défilement. */
const ABOVE = 60;
const BLEND: TilePhoto[] = [
  { name: 'coriandre', style: { width: 120, height: 120, right: 52, top: -26 } },
  { name: 'champignon', style: { width: 86, height: 86, right: 66, top: 34 } },
  { name: 'tomate', style: { width: 122, height: 122, right: -26, top: -8 } },
];

/** La même nappe, en plus sombre : pour la barre d'onglets. */
const darker = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.68).toString(16).padStart(2, '0')).join('')}`;

/** L'accueil : une assiette sur sa nappe, le scanner, puis mélanger, le défi du jour et les derniers produits. */
export default function Home() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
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
  const lead = inProgress ?? planned;
  const recipes = tableOfTheDay(now, lead, opens);
  const served = lead && recipes[0]?.id === lead.id;
  const name = profile.first_name;

  // À l'ouverture, la table arrive en tournant, une fois la première assiette affichée.
  const shown = usePlateShown();
  const pos = useSharedValue(reduced ? 0 : -0.8);
  const intro = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!shown) return;
    intro.set(withTiming(1, { duration: 1150, easing: Easing.out(Easing.cubic) }));
  }, [shown, intro]);
  const table = recipes.map((r) => r.id).join();
  useEffect(() => {
    // La table a changé (nouveau jour, plat prévu) : on repart du premier plat.
    if (!shown) return;
    pos.set(withSpring(0, { stiffness: 46, damping: 12.5, mass: 1 }));
  }, [shown, pos, table]);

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
    <ScreenMotion>
      {focused ? <StatusBar style="light" /> : null}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, cloth]}>
          <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 12 }}>
            <Image source={STONE} style={{ position: 'absolute', top: -ABOVE, left: 0, width, height: Math.max(width * 2.17, 980), pointerEvents: 'none' }} contentFit="fill" accessible={false} />
            <View style={{ marginTop: 12 }}>
              <PlateTable recipes={recipes} pos={pos} intro={intro} first={!served ? undefined : inProgress ? 'en cours' : 'prévu'} evening={evening} />
            </View>
            {/* Au-dessus de l'assiette, dans les deux coins qu'elle laisse libres. */}
            <Animated.View entering={FadeIn.delay(300).duration(420)} style={{ position: 'absolute', top: insets.top + 6, left: 22, right: 22, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'box-none' }}>
              <View style={{ maxWidth: '46%' }}>
                <AppText accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.heavy, fontSize: 18, lineHeight: 24 }}>{evening ? 'Bonsoir' : 'Bonjour'}{name ? ` ${name}` : ''}</AppText>
                {streak ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Flame size={14} color={colors.honey} fill={colors.honey} strokeWidth={2.2} />
                    <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 19 }}>{streak} jour{streak > 1 ? 's' : ''}</AppText>
                  </View>
                ) : null}
              </View>
              <Me streak={streak} name={name} fresh={fresh.length} />
            </Animated.View>
            <View style={{ paddingHorizontal: 16 }}>
              <Appear index={2} style={{ marginTop: compact ? 6 : 12, marginBottom: 12 }}><ScanBar /></Appear>
              {lead && !served ? <Appear index={3} style={{ marginBottom: 12 }}><Tonight recipe={lead} cooking={!!inProgress} evening={evening} /></Appear> : null}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <HomeTile title="Mélanger" text="Tes aliments deviennent un plat." label="Mélanger mes aliments pour trouver une recette" photos={BLEND} onPress={() => router.push('/melange')} />
                <DailyQuiz />
              </View>
              <View style={{ paddingTop: 28, paddingHorizontal: 6, gap: 2 }}>
                <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 26 }}>Tes derniers produits</AppText>
                {scans.length ? <ProductShelf scans={scans} /> : <AppText style={{ fontFamily: fonts.regular, opacity: 0.78, paddingBottom: 12 }}>Scanne un paquet{'\u00A0'}: il s’affichera ici, avec son verdict.</AppText>}
              </View>
            </View>
          </Animated.ScrollView>
        </Animated.View>
      </GestureHandlerRootView>
    </ScreenMotion>
  );
}

/** Le profil. Un point vert dit qu'une médaille attend. */
function Me({ streak, name, fresh }: { streak: number; name: string | null; fresh: number }) {
  return (
    <PressableScale accessibilityLabel={['Mon profil', streak ? `${streak} jour${streak > 1 ? 's' : ''} actif${streak > 1 ? 's' : ''}` : null, fresh ? 'une médaille à ouvrir' : null].filter(Boolean).join(', ')} hitSlop={8} scaleTo={0.92} onPress={() => router.navigate('/profil')}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bar, alignItems: 'center', justifyContent: 'center' }}>
      {name ? <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.black, fontSize: 17, lineHeight: 23 }}>{name.charAt(0).toUpperCase()}</AppText> : <User size={19} color={colors.ink} strokeWidth={2.2} />}
      {fresh ? <Animated.View entering={ZoomIn.delay(500).duration(260)} style={{ position: 'absolute', top: -1, right: -1, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.strong }} /> : null}
    </PressableScale>
  );
}

/** Le plat en cours ou prévu, quand il n'a pas d'assiette vue du dessus : sa photo garde sa vraie forme. */
function Tonight({ recipe, cooking, evening }: { recipe: Recipe; cooking: boolean; evening: boolean }) {
  const line = cooking ? 'Tu en étais là' : `Prévu ${evening ? 'ce soir' : 'aujourd’hui'}`;
  return (
    <PressableScale accessibilityLabel={`${cooking ? 'Reprendre' : line}, ${recipe.title}`} scaleTo={0.975}
      onPress={() => router.push(cooking ? { pathname: '/cuisine/[id]', params: { id: recipe.id } } : { pathname: '/recette/[id]', params: { id: recipe.id } })}
      style={{ borderRadius: radius.lg, backgroundColor: colors.tile, padding: 10, paddingRight: 18, gap: 14, flexDirection: 'row', alignItems: 'center' }}>
      <RecipePhoto recipe={recipe} iconSize={48} style={{ width: 64, height: 64, borderRadius: radius.md }} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" numberOfLines={1} style={{ color: colors.strong }}>{line}</AppText>
        <AppText variant="h2" numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ fontSize: 17, lineHeight: 22 }}>{recipe.title}</AppText>
      </View>
      <ArrowRight size={20} color={colors.ink} strokeWidth={2.4} />
    </PressableScale>
  );
}

/** Le geste principal de l'app, toujours visible sans défiler. */
function ScanBar() {
  const small = useWindowDimensions().width < 360;
  const { scan } = useTableSize();
  return (
    <PressableScale accessibilityLabel="Scanner un produit" onPress={() => router.navigate('/scan')} scaleTo={0.975}
      style={{ height: scan, borderRadius: radius.lg, backgroundColor: colors.strong, paddingHorizontal: small ? 14 : 18, gap: small ? 12 : 15, flexDirection: 'row', alignItems: 'center' }}>
      <Viewfinder />
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: small ? 17 : 19, lineHeight: 25, color: colors.onStrong }}>Scanner un produit</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.onStrong, opacity: 0.72 }}>{small ? 'Vegan ou pas\u00A0?' : 'Vegan ou pas, tout de suite'}</AppText>
      </View>
      <ArrowRight size={22} color={colors.onStrong} strokeWidth={2.4} />
    </PressableScale>
  );
}

/** Un petit viseur : le trait passe sur le code-barres, comme dans l'écran du scanner. */
function Viewfinder() {
  const moving = useContext(MotionContext);
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (!moving || reduced) return;
    y.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(y);
  }, [moving, reduced, y]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: -10 + 20 * y.get() }] }));
  return (
    <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
      <Scan size={42} color={colors.onStrong} strokeWidth={1.7} style={{ position: 'absolute' }} />
      <Barcode size={23} color={colors.onStrong} strokeWidth={2} />
      <Animated.View style={[{ position: 'absolute', width: 30, height: 2.5, borderRadius: 2, backgroundColor: colors.roseBg }, line]} />
    </View>
  );
}
