import { useWindowDimensions, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Flame, Shuffle, User } from 'lucide-react-native';
import Animated, { FadeIn, FadeInUp, useAnimatedScrollHandler, useSharedValue, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, AppText, Headline, PressableScale } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { Brocco } from '@/components/Brocco';
import { DailyQuiz } from '@/components/DailyQuiz';
import { MixEntry } from '@/components/melange/MixEntry';
import { MotionContext } from '@/components/motion';
import { Object3D } from '@/components/Object3D';
import { PhotoShade } from '@/components/PhotoShade';
import { ProductShelf } from '@/components/ProductShelf';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { Scene, useSceneSize } from '@/components/Scene';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { daylightAt, useNow } from '@/lib/daylight';
import { isFresh, useCooking } from '@/lib/cooking';
import { streakOf, useHabits, weekOf } from '@/lib/habits';
import { usePremium } from '@/lib/premium';
import { duration, euros, findRecipe, ideasOfTheDay, useCarnet, type Recipe } from '@/lib/recipes';
import { useSemaine, weekAhead } from '@/lib/semaine';
import { uniqueByProduct, useScans, useScanSync } from '@/lib/scans';
import { colors, fonts, lift, radius, shadow } from '@/theme/theme';

/** Assez basse pour que « Mélanger » se devine dessous. */
const PHOTO = 176;

/** L'accueil : scanner, le dîner de ce soir, mélanger, le défi du jour, et tout en bas les derniers produits. */
export default function Home() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const scene = useSceneSize();
  const { profile } = useAuth();
  const { days } = useHabits();
  useScanSync();
  const scans = uniqueByProduct(useScans()).slice(0, 8);
  const carnet = useCarnet();
  const { premium, opens } = usePremium();
  const menu = useSemaine();
  const cooking = useCooking();
  const { fresh } = useFreshBadges();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scroll.set(e.contentOffset.y));

  const now = useNow();
  const light = daylightAt(now);
  const evening = now.getHours() >= 17 || now.getHours() < 6;
  const streak = streakOf(days, now);
  const inProgress = cooking && isFresh(cooking) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const planned = premium ? weekAhead(menu, carnet, now)[0].recipe : undefined;
  const tonight = inProgress ?? planned ?? ideasOfTheDay(carnet, now, 1, premium ? undefined : opens)[0];
  const name = profile.first_name;
  // Sa taille suit celle du décor, comme son ombre.
  const brocco = Math.min(210, scene.width * 0.47);
  // Le point du décor où tombe son ombre (scripts/3d/jardin.py).
  const feet = scene.at(0.5, 0.8);

  return (
    <MotionContext.Provider value={focused}>
      {focused ? <StatusBar style={light === 'nuit' ? 'light' : 'dark'} /> : null}
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 12 }}>
          <Scene name={light} scroll={scroll}>
            <Animated.View entering={FadeInUp.duration(420)} style={{ position: 'absolute', top: insets.top + 16, left: 22, right: 140 }}>
              <Headline lead={evening ? 'Bonsoir' : 'Bonjour'} strong={name || 'toi'} color={light === 'nuit' ? colors.ink : colors.onStrong} />
            </Animated.View>
            <Me streak={streak} name={name} fresh={fresh.length} top={insets.top + 14} />
            <Animated.View entering={FadeIn.delay(100).duration(420)} style={{ position: 'absolute', left: feet.x - brocco / 2, top: feet.y - brocco * 1.2 * 0.94 }}>
              <Brocco mood={days.length && !weekOf(days, now).some((d) => d.today && d.active) ? 'wave' : 'happy'} size={brocco} playful />
            </Animated.View>
          </Scene>

          <View style={{ marginTop: -34, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.bg, paddingHorizontal: 20 }}>
            <Appear index={1} style={{ marginTop: -30 }}><ScanBar /></Appear>
            {tonight ? <Appear index={2} style={{ marginTop: 18 }}><Tonight recipe={tonight} height={PHOTO} when={inProgress ? 'Tu en étais là' : evening ? 'Ce soir' : 'Aujourd’hui'} resume={!!inProgress} /></Appear> : null}
            <Appear index={3} style={{ marginTop: 14 }}><MixEntry /></Appear>
            <Appear index={4} style={{ marginTop: 12 }}><DailyQuiz /></Appear>
            <Appear index={5} style={{ marginTop: 20, gap: 4 }}>
              <AppText variant="h2" accessibilityRole="header">Tes derniers produits</AppText>
              {scans.length ? <ProductShelf scans={scans} /> : <AppText variant="caption" style={{ paddingBottom: 12 }}>Scanne un paquet : il s’affichera ici, avec son verdict.</AppText>}
            </Appear>
          </View>
        </Animated.ScrollView>
      </View>
    </MotionContext.Provider>
  );
}

/** Série et profil dans un seul bouton. Un point vert dit qu'une médaille attend. */
function Me({ streak, name, fresh, top }: { streak: number; name: string | null; fresh: number; top: number }) {
  return (
    <PressableScale accessibilityLabel={['Mon profil', streak ? `${streak} jour${streak > 1 ? 's' : ''} actif${streak > 1 ? 's' : ''}` : null, fresh ? 'une médaille à ouvrir' : null].filter(Boolean).join(', ')} hitSlop={8} scaleTo={0.92} onPress={() => router.navigate('/profil')}
      style={[{ position: 'absolute', top, right: 20, height: 48, minWidth: 48, borderRadius: 24, paddingHorizontal: 14, gap: 10, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, shadow]}>
      {streak ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Flame size={18} color={colors.honey} fill={colors.honey} strokeWidth={2.2} />
          <AppText variant="label" maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.black, fontSize: 16 }}>{streak}</AppText>
        </View>
      ) : null}
      {name ? <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.black, fontSize: 19, lineHeight: 26 }}>{name.charAt(0).toUpperCase()}</AppText> : <User size={20} color={colors.ink} strokeWidth={2.4} />}
      {fresh ? <Animated.View entering={ZoomIn.delay(500).duration(260)} style={{ position: 'absolute', top: -1, right: 3, width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: colors.surface, backgroundColor: colors.strong }} /> : null}
    </PressableScale>
  );
}

/** Le geste principal de l'app : l'objet dépasse de la barre, on a envie de l'attraper. */
function ScanBar() {
  const small = useWindowDimensions().width < 360;
  return (
    <PressableScale accessibilityLabel="Scanner un produit" onPress={() => router.navigate('/scan')} scaleTo={0.975}
      style={[{ height: 80, borderRadius: 28, backgroundColor: colors.strong, paddingLeft: small ? 98 : 116, paddingRight: 16, flexDirection: 'row', alignItems: 'center' }, lift]}>
      <View style={{ position: 'absolute', left: -4, bottom: 0 }}><Object3D name="scan" size={116} /></View>
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: small ? 15.5 : 19, lineHeight: 25, color: colors.onStrong }}>Scanner un produit</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.onStrong, opacity: 0.66 }}>{small ? 'Vegan ou pas\u00A0?' : 'Vegan ou pas, tout de suite'}</AppText>
      </View>
      <ArrowRight size={22} color={colors.onStrong} strokeWidth={2.4} />
    </PressableScale>
  );
}

/** Le dîner du jour. Le bouton du haut mène aux autres idées. */
function Tonight({ recipe, height, when, resume }: { recipe: Recipe; height: number; when: string; resume: boolean }) {
  const facts = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? `${euros(recipe.price)}/pers.` : null].filter(Boolean).join('  ·  ');
  return (
    <View>
      <PressableScale accessibilityLabel={`${when}\u00A0: ${recipe.title}`} scaleTo={0.98}
        onPress={() => router.push({ pathname: resume ? '/cuisine/[id]' : '/recette/[id]', params: { id: recipe.id } })}
        style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.photoShade }}>
        <RecipePhoto recipe={recipe} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} iconSize={90} />
        <PhotoShade from={0.2} />
        <View style={{ position: 'absolute', left: 18, right: 18, bottom: 16, gap: 2 }}>
          <AppText variant="label" style={{ color: colors.white }}>{when}</AppText>
          <AppText variant="title" numberOfLines={2} style={{ fontSize: 25, lineHeight: 28, color: colors.white }}>{recipe.title}</AppText>
          {facts ? <AppText variant="caption" style={{ color: colors.white, opacity: 0.86, marginTop: 3 }}>{facts}</AppText> : null}
        </View>
      </PressableScale>
      {resume ? null : (
        <PressableScale accessibilityLabel="Autres idées" onPress={() => router.push('/idees')} scaleTo={0.92} hitSlop={8}
          style={{ position: 'absolute', top: 12, right: 12, height: 40, borderRadius: 20, paddingHorizontal: 14, backgroundColor: colors.bar, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Shuffle size={15} color={colors.ink} strokeWidth={2.6} />
          <AppText variant="label" maxFontSizeMultiplier={1.1}>Autre idée</AppText>
        </PressableScale>
      )}
    </View>
  );
}
