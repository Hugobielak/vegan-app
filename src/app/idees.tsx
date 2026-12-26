import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Heart, Share2, X } from 'lucide-react-native';
import Animated, { Easing, Extrapolation, FadeIn, FadeInDown, interpolate, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { AppText, Button, IconButton, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { PhotoShade } from '@/components/PhotoShade';
import { CountUp } from '@/components/recettes/CountUp';
import { MenuCover } from '@/components/recettes/MenuCover';
import { MenuPoster } from '@/components/recettes/Posters';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { ShareSheet } from '@/components/ShareSheet';
import { useAuth } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { usePremium } from '@/lib/premium';
import { duration, euros, ideasOfTheDay, keepRecipe, menuPrice, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { planRecipes, shopFor } from '@/lib/semaine';
import { colors, lift, shadow, springs } from '@/theme/theme';

const close = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

/** Idées du jour : à droite on garde, à gauche on passe. À la fin, tout part dans les courses. */
export default function Idees() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const carnet = useCarnet();
  const { premium, opens } = usePremium();
  // Liste figée à l'ouverture : garder une recette ne doit pas changer la pile.
  const [deck] = useState(() => ideasOfTheDay(carnet, new Date(), 7, premium ? undefined : opens));
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState<Recipe[]>([]);
  // La pile attend sous sa couverture.
  const [cover, setCover] = useState<'fermée' | 'tourne' | null>(deck.length ? 'fermée' : null);
  const covered = cover === 'fermée';
  // Ordre donné par les boutons à la carte du dessus : elle part toute seule du bon côté.
  const household = useAuth().profile?.household_size;
  const [order, setOrder] = useState<boolean | null>(null);

  const shown = useSharedValue(covered ? 0 : 1);
  useEffect(() => {
    if (!covered) shown.set(withTiming(1, { duration: 420 }));
  }, [covered, shown]);
  const tools = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateY: (1 - shown.get()) * 24 }] }));

  function settle(keep: boolean) {
    const recipe = deck[at];
    if (!recipe) return;
    if (keep) {
      keepRecipe(recipe.id);
      setKept((k) => [...k, recipe]);
      haptics.success();
    } else haptics.select();
    setAt(at + 1);
    setOrder(null);
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 12) + 10, paddingHorizontal: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton icon={X} label="Fermer" onPress={close} />
          <AppText variant="label" accessibilityRole="header" style={{ flex: 1, fontSize: 16 }}>{at < deck.length && !covered ? 'Compose ton menu' : ''}</AppText>
          {at < deck.length && !covered ? <AppText variant="label" style={{ color: colors.muted }}>{at + 1} / {deck.length}</AppText> : null}
        </View>

        {at < deck.length ? (
          <>
            <View style={{ flex: 1, zIndex: cover ? 1 : 0 }}>
              {cover ? <MenuCover recipes={deck} onOpen={() => setCover('tourne')} onGone={() => setCover(null)} /> : null}
              {deck.slice(at, at + 3).reverse().map((r, i, all) => (
                <SwipeCard key={r.id} hidden={covered} recipe={r} depth={all.length - 1 - i} order={i === all.length - 1 ? order : null} width={width} onSettle={settle} />
              ))}
            </View>
            <Animated.View aria-hidden={covered} pointerEvents={covered ? 'none' : 'auto'} style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, tools]}>
              <RoundButton icon={X} label="Passer" bg={colors.surface} fg={colors.ink} onPress={() => setOrder(false)} />
              <Tally recipes={kept} price={menuPrice(kept, household)} />
              <RoundButton icon={Heart} label="Garder dans le menu" bg={colors.strong} fg={colors.onStrong} big onPress={() => setOrder(true)} />
            </Animated.View>
          </>
        ) : <Bilan kept={kept} />}
      </View>
    </GestureHandlerRootView>
  );
}

function RoundButton({ icon: Icon, label, bg, fg, big, onPress }: { icon: typeof X; label: string; bg: string; fg: string; big?: boolean; onPress: () => void }) {
  const size = big ? 76 : 62;
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} haptic={false} scaleTo={0.88} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, shadow]}>
      <Icon size={big ? 32 : 26} color={fg} fill={big ? fg : colors.clear} strokeWidth={2.6} />
    </PressableScale>
  );
}

function SwipeCard({ recipe, hidden, depth, order, width, onSettle }: { recipe: Recipe; hidden: boolean; depth: number; order: boolean | null; width: number; onSettle: (keep: boolean) => void }) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const level = useSharedValue(depth);
  // De 0 à 1 : la carte gardée rétrécit et file vers le menu, en bas de l'écran.
  const join = useSharedValue(0);
  const drop = useWindowDimensions().height * 0.42;
  useEffect(() => {
    level.set(withSpring(depth, springs.soft));
  }, [depth, level]);
  useEffect(() => {
    if (order === null) return;
    if (order) join.set(withTiming(1, { duration: 420, easing: Easing.in(Easing.cubic) }, (done) => { if (done) scheduleOnRN(onSettle, true); }));
    else x.set(withTiming(-width * 1.4, { duration: 340 }, (done) => { if (done) scheduleOnRN(onSettle, false); }));
    // L'ordre seul lance le départ : onSettle change à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  const pan = usePanGesture({
    enabled: !hidden && depth === 0 && order === null,
    activeOffsetX: [-8, 8],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      y.set(e.translationY * 0.35);
    },
    onDeactivate: (e) => {
      'worklet';
      const keep = e.translationX > 0;
      const gone = Math.abs(e.translationX) > width * 0.28 || (Math.abs(e.velocityX) > 700 && e.velocityX > 0 === keep);
      if (!gone || e.canceled) {
        x.set(withSpring(0, springs.soft));
        y.set(withSpring(0, springs.soft));
        return;
      }
      if (keep) join.set(withTiming(1, { duration: 380, easing: Easing.in(Easing.cubic) }, (done) => { if (done) scheduleOnRN(onSettle, true); }));
      else x.set(withTiming(-width * 1.4, { duration: 220 }, (done) => { if (done) scheduleOnRN(onSettle, false); }));
    },
  });

  // Relâcher la carte après l'avoir fait glisser ne doit pas ouvrir la recette.
  const open = () => {
    if (Math.abs(x.get()) < 6) router.push({ pathname: '/recette/[id]', params: { id: recipe.id } });
  };

  const card = useAnimatedStyle(() => ({
    opacity: interpolate(level.get(), [1, 2], [1, 0.6], Extrapolation.CLAMP) * interpolate(join.get(), [0.85, 1], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: x.get() * (1 - join.get()) },
      { translateY: y.get() + level.get() * 34 + join.get() * drop },
      { rotate: `${(x.get() / width) * 13 * (1 - join.get())}deg` },
      { scale: (1 - level.get() * 0.055) * (1 - join.get() * 0.86) },
    ],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: Math.max(join.get() > 0 ? 1 : 0, interpolate(x.get(), [20, width * 0.25], [0, 1], Extrapolation.CLAMP)) }));
  const no = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-width * 0.25, -20], [1, 0], Extrapolation.CLAMP) }));

  const facts = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? `${euros(recipe.price)}/pers.` : null, recipe.protein !== null ? `${recipe.protein}\u00A0g prot.` : null].filter(Boolean).join('  ·  ');
  return (
    <GestureDetector gesture={pan}>
      <Animated.View aria-hidden={hidden || depth > 0} pointerEvents={hidden || depth ? 'none' : 'auto'}
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 34, borderRadius: 40, backgroundColor: colors.photoShade }, lift, card]}>
        <View style={{ flex: 1, borderRadius: 40, overflow: 'hidden' }}>
          <RecipePhoto recipe={recipe} iconSize={200} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <PhotoShade from={0.4} />
          <Animated.View style={[{ position: 'absolute', top: 30, left: 26, transform: [{ rotate: '-7deg' }] }, yes]}><Stamp label="Je garde" bg={colors.green} /></Animated.View>
          <Animated.View style={[{ position: 'absolute', top: 30, right: 26, transform: [{ rotate: '7deg' }] }, no]}><Stamp label="Pas ce soir" bg={colors.surface} /></Animated.View>
          <PressableScale scaleTo={0.98} accessibilityLabel={`Ouvrir ${recipe.title}, ${facts}`} onPress={open}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 26, paddingBottom: 28, paddingTop: 60, gap: 9 }}>
            <AppText variant="display" style={{ fontSize: 36, lineHeight: 38, letterSpacing: -1.5, color: colors.white }}>{recipe.title}</AppText>
            {recipe.pitch ? <AppText style={{ color: colors.white, opacity: 0.86, fontSize: 16, lineHeight: 22 }}>{recipe.pitch}</AppText> : null}
            <AppText variant="label" style={{ color: colors.white, opacity: 0.86, lineHeight: 20 }}>{facts}</AppText>
          </PressableScale>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

/** Le menu qui se compose : les dernières photos gardées, et le prix qui monte. */
function Tally({ recipes, price }: { recipes: Recipe[]; price: number }) {
  const n = recipes.length;
  const pop = useSharedValue(1);
  useEffect(() => {
    if (n) pop.set(withSequence(withTiming(1.14, { duration: 110 }), withSpring(1, springs.pop)));
  }, [n, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  if (!n) return <AppText variant="label" style={{ flex: 1, textAlign: 'center', color: colors.muted, paddingHorizontal: 10 }}>{'Garde ce qui\nte fait envie'}</AppText>;
  return (
    <Animated.View accessible accessibilityLabel={`${n} recette${n > 1 ? 's' : ''} au menu, ${euros(price)} en tout`} style={[{ flex: 1, alignItems: 'center', gap: 3 }, style]}>
      <View style={{ flexDirection: 'row' }}>
        {recipes.slice(-4).map((r, i) => (
          <Animated.View key={r.id} entering={FadeIn.duration(160)} layout={LinearTransition} style={{ marginLeft: i ? -12 : 0, borderWidth: 2.5, borderColor: colors.bg, borderRadius: 14 }}>
            <RecipePhoto recipe={r} style={{ width: 32, height: 32, borderRadius: 11 }} iconSize={28} />
          </Animated.View>
        ))}
      </View>
      <CountUp value={price} format={euros} variant="title" style={{ fontSize: 23, lineHeight: 28, letterSpacing: -0.8, fontVariant: ['tabular-nums'] }} />
    </Animated.View>
  );
}

const Stamp = ({ label, bg }: { label: string; bg: string }) => (
  <View style={{ height: 48, borderRadius: 24, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: bg }}>
    <AppText variant="h2" style={{ color: colors.white }}>{label}</AppText>
  </View>
);

/** Position de chaque tirage dans l'éventail de fin. */
const FAN = [[0, 0, -7], [1, 0.12, 5], [0.5, 0.62, -2], [0.02, 0.72, 6], [1, 0.8, -6]] as const;

function Bilan({ kept }: { kept: Recipe[] }) {
  const carnet = useCarnet();
  const { profile } = useAuth();
  const pantry = usePantry();
  const { premium } = usePremium();
  const n = kept.length;
  const { width, height } = useWindowDimensions();

  function shop() {
    shopFor(kept, profile?.household_size, pantry);
    haptics.success();
    router.dismissTo('/courses');
  }

  const [sharing, setSharing] = useState(false);
  const people = profile?.household_size ?? 0;
  const facts = n ? `Prix estimé${people > 1 ? ` pour ${people} personnes` : `, ${kept.reduce((sum, r) => sum + r.servings, 0)} parts en tout`}. Brocco additionne les quantités dans ta liste de courses.` : 'Demain, Brocco te propose d’autres idées.';
  const area = Math.min(height - 480, 330);
  const print = Math.min(area * 0.62, 190);
  return (
    <View style={{ flex: 1, justifyContent: 'space-between', gap: 20 }}>
      {n ? (
        <View style={{ height: area, marginTop: 14 }}>
          {kept.slice(0, FAN.length).map((r, i) => {
            const [px, py, turn] = n === 1 ? [0.5, 0.2, -4] : FAN[i];
            const free = width - 40 - print;
            return (
              <Animated.View key={r.id} entering={FadeInDown.delay(80 + i * 90).duration(450)} style={{ position: 'absolute', left: free * px, top: (area - print) * Math.min(1, py) }}>
                <PressableScale accessibilityLabel={`Ouvrir ${r.title}`} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: r.id } })}
                  style={[{ borderRadius: 30, backgroundColor: colors.white, padding: 5, transform: [{ rotate: `${turn}deg` }] }, lift]}>
                  <RecipePhoto recipe={r} style={{ width: print - 10, height: print - 10, borderRadius: 25 }} />
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      ) : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Brocco mood="wave" size={190} label="" playful /></View>}
      <Animated.View entering={FadeInDown.delay(n ? 260 : 0).duration(450)} style={{ gap: 8 }}>
        <AppText variant="display">{n ? `${n} recette${n > 1 ? 's' : ''} pour` : 'Rien ce soir\u00A0?'}</AppText>
        {n ? <CountUp value={menuPrice(kept, people)} format={euros} duration={1400} variant="display" style={{ marginTop: -12, fontSize: 62, lineHeight: 70, letterSpacing: -3, color: colors.green, fontVariant: ['tabular-nums'] }} /> : null}
        <AppText style={{ color: colors.muted, fontSize: 16, lineHeight: 23 }}>{facts}</AppText>
        <View style={{ gap: 10, marginTop: 14 }}>
          {n ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Tout ajouter aux courses" onPress={shop} style={{ flex: 1, paddingHorizontal: 8 }} />
              <Button variant="secondary" label="" icon={Share2} accessibilityLabel="Partager mon menu" onPress={() => setSharing(true)} style={{ width: 58, paddingHorizontal: 0, gap: 0 }} />
            </View>
          ) : null}
          {n ? <Button variant="secondary" label="Mettre dans ma semaine" haptic={false} onPress={() => { if (!premium) return router.push('/premium'); planRecipes(kept, carnet); haptics.success(); router.replace('/semaine'); }} /> : <Button label="Retour au carnet" onPress={close} />}
        </View>
      </Animated.View>
      <ShareSheet visible={sharing} onClose={() => setSharing(false)} title="Ton menu en affiche" poster={<MenuPoster recipes={kept} price={menuPrice(kept, people)} people={people} />} />
    </View>
  );
}
