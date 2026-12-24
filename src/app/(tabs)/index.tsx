import { useContext, useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, ChevronRight, Clock, Flame, User } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeInUp, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, AppText, Button, PressableScale, ProgressBar } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { Brocco } from '@/components/Brocco';
import { DailyQuiz } from '@/components/DailyQuiz';
import { Medal } from '@/components/Medal';
import { MixEntry } from '@/components/melange/MixEntry';
import { MotionContext } from '@/components/motion';
import { Object3D } from '@/components/Object3D';
import { PhotoShade } from '@/components/PhotoShade';
import { ProductShelf } from '@/components/ProductShelf';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { Scene, useSceneSize } from '@/components/Scene';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { useBadges } from '@/lib/badges';
import { isFresh, useCooking } from '@/lib/cooking';
import { streakOf, useHabits, weekOf } from '@/lib/habits';
import { duration, euros, findRecipe, ideasOfTheDay, useCarnet, type Recipe } from '@/lib/recipes';
import { uniqueByProduct, useScans, useScanSync } from '@/lib/scans';
import { colors, fonts, lift, radius, shadow } from '@/theme/theme';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const BROCCO = 172;

export default function Home() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const scene = useSceneSize();
  const { profile } = useAuth();
  const { days } = useHabits();
  const scans = uniqueByProduct(useScans()).slice(0, 8);
  useScanSync();
  const carnet = useCarnet();
  const cooking = useCooking();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scroll.set(e.contentOffset.y));

  const now = new Date();
  const evening = now.getHours() >= 17 || now.getHours() < 6;
  const streak = streakOf(days, now);
  const inProgress = cooking && isFresh(cooking) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const tonight = inProgress ?? ideasOfTheDay(carnet, now, 1)[0];
  const name = profile.first_name;
  // Le dessus du socle vert, dans le décor.
  const feet = scene.at(0.632, 0.775);

  return (
    <MotionContext.Provider value={focused}>
      {focused ? <StatusBar style="dark" /> : null}
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 28 }}>
          <Scene name={evening ? 'soir' : 'jour'} scroll={scroll}>
            <Animated.View entering={FadeInUp.duration(500)} style={{ position: 'absolute', top: insets.top + 16, left: 22, right: 80 }}>
              <AppText variant="label" style={{ opacity: 0.72 }}>{DAYS[now.getDay()]} {now.getDate()} {MONTHS[now.getMonth()]}</AppText>
              <AppText variant="display" numberOfLines={2} adjustsFontSizeToFit accessibilityRole="header" style={{ marginTop: 4 }}>{evening ? 'Bonsoir' : 'Bonjour'}{name ? `\n${name}` : ''}</AppText>
            </Animated.View>
            <PressableScale accessibilityLabel="Mon profil et mes médailles" hitSlop={8} scaleTo={0.9} onPress={() => router.navigate('/profil')}
              style={[{ position: 'absolute', top: insets.top + 14, right: 20, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }, shadow]}>
              {name ? <AppText maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.black, fontSize: 20, lineHeight: 26 }}>{name.charAt(0).toUpperCase()}</AppText> : <User size={21} color={colors.ink} strokeWidth={2.3} />}
            </PressableScale>
            <NewMedal {...scene.at(0.215, 0.615)} />
            <Animated.View entering={FadeIn.delay(150).duration(500)} style={{ position: 'absolute', left: feet.x - BROCCO / 2, top: feet.y - BROCCO * 1.2 * 0.94 }}>
              <Brocco mood={days.length && !weekOf(days, now).some((d) => d.today && d.active) ? 'wave' : 'happy'} size={BROCCO} playful />
            </Animated.View>
          </Scene>

          <View style={{ marginTop: -34, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.bg, paddingHorizontal: 20, gap: 38 }}>
            <Appear index={1} style={{ marginTop: -30 }}><ScanBar /></Appear>

            {tonight ? (
              <Appear index={2} style={{ gap: 14 }}>
                <SectionTitle title={inProgress ? 'Tu en étais là' : evening ? 'Ce soir' : 'Aujourd’hui'} action="Autres idées" onPress={() => router.push('/idees')} />
                <Tonight recipe={tonight} resume={!!inProgress} />
              </Appear>
            ) : null}

            <Appear index={3}><MixEntry /></Appear>

            <Appear index={4}><DailyQuiz /></Appear>

            <Appear index={5} style={{ gap: 26 }}><Week streak={streak} days={days} now={now} /><NextMedal /></Appear>

            <Appear index={6} style={{ gap: 4 }}>
              <SectionTitle title="Tes derniers produits" />
              {scans.length ? <ProductShelf scans={scans} /> : (
                <View style={{ gap: 16, paddingTop: 4 }}>
                  <AppText style={{ color: colors.muted }}>Prends un paquet dans ton placard : il s’affichera ici, avec son verdict.</AppText>
                  <Button label="Faire mon premier scan" onPress={() => router.navigate('/scan')} />
                </View>
              )}
            </Appear>
          </View>
        </Animated.ScrollView>
      </View>
    </MotionContext.Provider>
  );
}

function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
      <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>{title}</AppText>
      {action ? (
        <PressableScale onPress={onPress} hitSlop={12}><AppText variant="label" style={{ color: colors.green }}>{action}</AppText></PressableScale>
      ) : null}
    </View>
  );
}

/** Le geste principal de l'app : l'objet dépasse de la barre, on a envie de l'attraper. */
function ScanBar() {
  const small = useWindowDimensions().width < 360;
  return (
    <PressableScale accessibilityLabel="Scanner un produit" onPress={() => router.navigate('/scan')} scaleTo={0.975}
      style={[{ height: 84, borderRadius: 30, backgroundColor: colors.ink, paddingLeft: small ? 98 : 116, paddingRight: 16, flexDirection: 'row', alignItems: 'center' }, lift]}>
      <View style={{ position: 'absolute', left: -4, bottom: 0 }}><Object3D name="scan" size={124} /></View>
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: small ? 15.5 : 19, lineHeight: 25, color: colors.white }}>Scanner un produit</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.white, opacity: 0.66 }}>{small ? 'Vegan ou pas\u00A0?' : 'Vegan ou pas, tout de suite'}</AppText>
      </View>
      <ArrowRight size={22} color={colors.white} strokeWidth={2.4} />
    </PressableScale>
  );
}

function Tonight({ recipe, resume }: { recipe: Recipe; resume: boolean }) {
  const facts = [recipe.price !== null ? `${euros(recipe.price)} / pers.` : null, recipe.protein !== null ? `${Math.round(recipe.protein)}\u00A0g de protéines` : null].filter(Boolean).join('  ·  ');
  return (
    <PressableScale accessibilityLabel={`${resume ? 'Reprendre' : 'Voir'} ${recipe.title}`} scaleTo={0.98}
      onPress={() => router.push({ pathname: resume ? '/cuisine/[id]' : '/recette/[id]', params: { id: recipe.id } })}
      style={[{ height: 420, borderRadius: radius.xl, backgroundColor: colors.photoShade }, lift]}>
      <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
        <RecipePhoto recipe={recipe} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} iconSize={90} />
        <PhotoShade />
        {recipe.minutes ? (
          <View style={{ position: 'absolute', top: 18, left: 18, flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 13, borderRadius: 18, backgroundColor: colors.bar }}>
            <Clock size={15} color={colors.ink} strokeWidth={2.6} />
            <AppText variant="label">{duration(recipe.minutes)}</AppText>
          </View>
        ) : null}
        <View style={{ position: 'absolute', left: 22, right: 18, bottom: 22, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
          <View style={{ flex: 1, gap: 7 }}>
            <AppText variant="title" numberOfLines={3} style={{ fontSize: 29, lineHeight: 33, letterSpacing: -1, color: colors.white }}>{recipe.title}</AppText>
            {facts ? <AppText variant="label" style={{ color: colors.white, opacity: 0.84 }}>{facts}</AppText> : null}
          </View>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowRight size={23} color={colors.ink} strokeWidth={2.6} />
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

function Week({ streak, days, now }: { streak: number; days: string[]; now: Date }) {
  const week = weekOf(days, now);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {streak ? <Object3D name="flamme" size={92} /> : <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}><Flame size={54} color={colors.line} fill={colors.line} /></View>}
      <View style={{ flex: 1, gap: 11 }}>
        <View>
          <AppText variant="h2" style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.7 }}>{streak ? plural(streak, 'jour actif', 'jours actifs') : 'Lance ta série'}</AppText>
          <AppText variant="caption">{streak ? 'Un jour manqué ne casse rien.' : 'Un scan ou un défi suffit.'}</AppText>
        </View>
        <View accessible accessibilityLabel={`${plural(week.filter((d) => d.active).length, 'jour actif', 'jours actifs')} cette semaine`} style={{ flexDirection: 'row', gap: 6 }}>
          {week.map((d, i) => (
            <View key={i} style={{ flex: 1, gap: 5, alignItems: 'center' }}>
              <View style={{ alignSelf: 'stretch', height: 7, borderRadius: 4, backgroundColor: d.active ? colors.green : colors.line }} />
              <AppText maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontFamily: d.today ? fonts.black : fonts.bold, color: d.today ? colors.ink : colors.faint }}>{d.letter}</AppText>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Une médaille attend sur le socle, à côté de Brocco, et c'est toi qui l'ouvres. */
function NewMedal({ x, y }: { x: number; y: number }) {
  const { fresh, reveal } = useFreshBadges();
  const moving = useContext(MotionContext);
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const play = moving && !reduced && fresh.length > 0;
  useEffect(() => {
    if (!play) return;
    t.set(withRepeat(withSequence(withDelay(1500, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) })), withTiming(0, { duration: 0 })), -1));
    return () => cancelAnimation(t);
  }, [play, t]);
  const spin = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateY: `${t.get() * 360}deg` }] }));
  if (!fresh.length) return null;
  const last = fresh[fresh.length - 1];
  return (
    <Animated.View entering={FadeIn.delay(500).duration(420)} style={{ position: 'absolute', top: y - 92, left: x - 62 }}>
      <PressableScale accessibilityLabel={`Découvrir ma médaille ${last.title}`} onPress={reveal} hitSlop={8} scaleTo={0.94} style={{ width: 124, alignItems: 'center' }}>
        <Animated.View style={spin}><Medal id={last.id} won size={104} /></Animated.View>
        <View style={[{ marginTop: -6, height: 34, borderRadius: 17, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: colors.surface }, shadow]}>
          <AppText variant="label" maxFontSizeMultiplier={1.1}>{fresh.length > 1 ? `${fresh.length} à ouvrir` : 'À ouvrir'}</AppText>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

/** La médaille la plus proche d'être gagnée, avec ce qu'il reste à faire. */
function NextMedal() {
  const next = useBadges().filter((b) => !b.earned && !b.reached).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
  if (!next) return null;
  return (
    <PressableScale accessibilityLabel={`Prochaine médaille : ${next.title}, ${next.how}, ${next.value} sur ${next.goal}`} onPress={() => router.navigate('/profil')} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: 92, alignItems: 'center' }}><Medal id={next.id} won={false} size={84} /></View>
      <View style={{ flex: 1, gap: 9 }}>
        <View>
          <AppText variant="caption">Prochaine médaille</AppText>
          <AppText variant="h2" style={{ fontSize: 19, lineHeight: 25 }}>{next.title}</AppText>
        </View>
        {next.goal > 1 ? <ProgressBar value={next.value / next.goal} track={colors.line} label="Avancement" /> : null}
        <AppText variant="caption">{next.how}{next.goal > 1 ? ` · ${next.value} sur ${next.goal}` : ''}</AppText>
      </View>
      <ChevronRight size={20} color={colors.faint} strokeWidth={2.4} />
    </PressableScale>
  );
}
