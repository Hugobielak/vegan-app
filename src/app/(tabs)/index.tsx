import { useContext, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, User } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeInUp, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, AppText, PressableScale, Sheet } from '@/components/ui';
import { useFreshBadges } from '@/components/BadgeMoment';
import { Brocco } from '@/components/Brocco';
import { DailyQuiz } from '@/components/DailyQuiz';
import { IdeaPager } from '@/components/IdeaPager';
import { Medal } from '@/components/Medal';
import { MotionContext } from '@/components/motion';
import { Object3D } from '@/components/Object3D';
import { Scene, useSceneSize } from '@/components/Scene';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { lastWon } from '@/lib/badges';
import { isFresh, useCooking } from '@/lib/cooking';
import { dayKey, streakOf, useHabits, weekOf } from '@/lib/habits';
import { findRecipe, ideasOfTheDay, useCarnet } from '@/lib/recipes';
import { useScanSync } from '@/lib/scans';
import { colors, fonts, lift, shadow } from '@/theme/theme';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const TROPHY = 88;

export default function Home() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const scene = useSceneSize();
  const { profile } = useAuth();
  const { days } = useHabits();
  useScanSync();
  const carnet = useCarnet();
  const cooking = useCooking();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scroll.set(e.contentOffset.y));

  const now = new Date();
  const evening = now.getHours() >= 17 || now.getHours() < 6;
  const streak = streakOf(days, now);
  const inProgress = cooking && isFresh(cooking) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const ideas = [...(inProgress ? [inProgress] : []), ...ideasOfTheDay(carnet, now, 5).filter((r) => r.id !== inProgress?.id)];
  const name = profile.first_name;
  // Le dessus du socle vert, dans le décor.
  const feet = scene.at(0.632, 0.775);
  const brocco = Math.min(204, scene.width * 0.487);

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
            <Trophy {...scene.at(0.215, 0.66)} />
            <Animated.View entering={FadeIn.delay(150).duration(500)} style={{ position: 'absolute', left: feet.x - brocco / 2, top: feet.y - brocco * 1.2 * 0.94 }}>
              <Brocco mood={days.length && !weekOf(days, now).some((d) => d.today && d.active) ? 'wave' : 'happy'} size={brocco} playful />
            </Animated.View>
          </Scene>

          <View style={{ marginTop: -34, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.bg, paddingHorizontal: 20, gap: 30 }}>
            <Appear index={1} style={{ marginTop: -30 }}><ScanBar /></Appear>

            <Appear index={2} style={{ gap: 14 }}>
              <SectionTitle title={inProgress ? 'Tu en étais là' : evening ? 'Ce soir' : 'Aujourd’hui'} action="Tout voir" onPress={() => router.navigate('/carnet')} />
              <IdeaPager recipes={ideas} resumeId={inProgress?.id} />
            </Appear>

            <Appear index={3}><QuizRow streak={streak} /></Appear>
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
  return (
    <PressableScale accessibilityLabel="Scanner un produit" onPress={() => router.navigate('/scan')} scaleTo={0.975}
      style={[{ height: 84, borderRadius: 30, backgroundColor: colors.ink, paddingLeft: 116, paddingRight: 16, flexDirection: 'row', alignItems: 'center' }, lift]}>
      <View style={{ position: 'absolute', left: -4, bottom: 0 }}><Object3D name="scan" size={124} /></View>
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19, lineHeight: 25, color: colors.white }}>Scanner un produit</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.white, opacity: 0.66 }}>Vegan ou pas, tout de suite</AppText>
      </View>
      <ArrowRight size={22} color={colors.white} strokeWidth={2.4} />
    </PressableScale>
  );
}

/** Le socle porte la dernière médaille gagnée. Une nouvelle tourne sur elle-même jusqu'à ce qu'on l'ouvre. */
function Trophy({ x, y }: { x: number; y: number }) {
  const { fresh, reveal } = useFreshBadges();
  const { badges } = useHabits();
  const moving = useContext(MotionContext);
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const play = moving && !reduced && fresh.length > 0;
  useEffect(() => {
    if (!play) return;
    t.set(withRepeat(withSequence(withDelay(1500, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) })), withTiming(0, { duration: 0 })), -1));
    return () => {
      cancelAnimation(t);
      t.set(withTiming(0, { duration: 200 }));
    };
  }, [play, t]);
  const spin = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateY: `${t.get() * 360}deg` }] }));
  const last = fresh.at(-1)?.id ?? lastWon(badges);
  if (!last) return null;
  return (
    <Animated.View entering={FadeIn.delay(400).duration(420)} style={{ position: 'absolute', top: y - TROPHY * 0.93, left: x - TROPHY / 2 }}>
      <PressableScale accessibilityLabel={fresh.length ? 'Découvrir ma nouvelle médaille' : 'Voir mes médailles'} onPress={() => (fresh.length ? reveal() : router.navigate('/profil'))} hitSlop={8} scaleTo={0.94} style={{ width: TROPHY, alignItems: 'center' }}>
        <Animated.View style={spin}><Medal id={last} won size={TROPHY} /></Animated.View>
        {fresh.length ? (
          <Animated.View entering={FadeIn} style={[{ position: 'absolute', top: TROPHY + 4, height: 34, borderRadius: 17, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: colors.surface }, shadow]}>
            <AppText variant="label" numberOfLines={1} maxFontSizeMultiplier={1.1}>{fresh.length > 1 ? `${fresh.length} à ouvrir` : 'À ouvrir'}</AppText>
          </Animated.View>
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

/** Le défi du jour tient en une ligne ; la question s'ouvre dans une fenêtre. */
function QuizRow({ streak }: { streak: number }) {
  const { lastQuiz } = useHabits();
  const [open, setOpen] = useState(false);
  const played = lastQuiz?.day === dayKey();
  return (
    <>
      <PressableScale accessibilityLabel={played ? 'Revoir le défi du jour' : 'Jouer au défi du jour'} onPress={() => setOpen(true)} scaleTo={0.98}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 88, borderRadius: 30, backgroundColor: colors.lav, paddingLeft: 92, paddingRight: 20 }}>
        <View style={{ position: 'absolute', left: -6, bottom: -4 }}><Object3D name={played ? 'flamme' : 'question'} size={104} /></View>
        <View style={{ flex: 1 }}>
          <AppText variant="h2" style={{ fontSize: 19, lineHeight: 25 }}>{played ? 'Défi relevé' : 'Le défi du jour'}</AppText>
          <AppText variant="caption" style={{ color: colors.lavInk }}>{streak > 1 ? `${streak} jours de suite` : played ? 'Le prochain arrive demain' : 'Une question, dix secondes'}</AppText>
        </View>
        <ArrowRight size={22} color={colors.ink} strokeWidth={2.4} />
      </PressableScale>
      <Sheet visible={open} onClose={() => setOpen(false)} label="Le défi du jour"><DailyQuiz /></Sheet>
    </>
  );
}
