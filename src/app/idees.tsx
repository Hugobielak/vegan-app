import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ArrowRight, Heart, ShoppingCart, X } from 'lucide-react-native';
import Animated, { Extrapolation, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AppText, Button, Chip, IconButton, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { useAuth } from '@/lib/auth';
import { addFromRecipe } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { scale } from '@/lib/quantities';
import { duration, euros, ideasOfTheDay, inPantry, isStaple, keepRecipe, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { colors, radius, shadow, springs } from '@/theme/theme';

const close = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

/** Idées du jour : à droite on garde, à gauche on passe. À la fin, tout part dans les courses. */
export default function Idees() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const carnet = useCarnet();
  // Liste figée à l'ouverture : garder une recette ne doit pas changer la pile.
  const [deck] = useState(() => ideasOfTheDay(carnet, new Date()));
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState<Recipe[]>([]);
  // Ordre donné par les boutons à la carte du dessus : elle part toute seule du bon côté.
  const [order, setOrder] = useState<boolean | null>(null);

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
          <AppText variant="h2" accessibilityRole="header" style={{ flex: 1 }}>Les idées du jour</AppText>
          {at < deck.length ? <AppText variant="label" style={{ color: colors.muted }}>{at + 1} / {deck.length}</AppText> : null}
        </View>

        {at < deck.length ? (
          <>
            <View style={{ flex: 1 }}>
              {deck.slice(at, at + 3).reverse().map((r, i, all) => (
                <SwipeCard key={r.id} recipe={r} depth={all.length - 1 - i} order={i === all.length - 1 ? order : null} width={width} onSettle={settle} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22 }}>
              <RoundButton icon={X} label="Passer" bg={colors.surface} fg={colors.ink} onPress={() => setOrder(false)} />
              <RoundButton icon={Heart} label="Garder dans le carnet" bg={colors.ink} fg={colors.white} big onPress={() => setOrder(true)} />
            </View>
          </>
        ) : <Bilan kept={kept} />}
      </View>
    </GestureHandlerRootView>
  );
}

function RoundButton({ icon: Icon, label, bg, fg, big, onPress }: { icon: typeof X; label: string; bg: string; fg: string; big?: boolean; onPress: () => void }) {
  const size = big ? 76 : 62;
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} haptic={false} scaleTo={0.88} style={[{ width: size, height: size, borderRadius: size * 0.38, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, shadow]}>
      <Icon size={big ? 32 : 26} color={fg} fill={big ? fg : colors.clear} strokeWidth={2.6} />
    </PressableScale>
  );
}

function SwipeCard({ recipe, depth, order, width, onSettle }: { recipe: Recipe; depth: number; order: boolean | null; width: number; onSettle: (keep: boolean) => void }) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const level = useSharedValue(depth);
  useEffect(() => {
    level.set(withSpring(depth, springs.soft));
  }, [depth, level]);
  useEffect(() => {
    if (order === null) return;
    x.set(withTiming((order ? 1 : -1) * width * 1.4, { duration: 340 }, (done) => {
      if (done) scheduleOnRN(onSettle, order);
    }));
    // L'ordre seul lance le départ : onSettle change à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  const pan = usePanGesture({
    enabled: depth === 0 && order === null,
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
      x.set(withTiming((keep ? 1 : -1) * width * 1.4, { duration: 220 }, (done) => {
        if (done) scheduleOnRN(onSettle, keep);
      }));
    },
  });

  const card = useAnimatedStyle(() => ({
    opacity: interpolate(level.get(), [1, 2], [1, 0.6], Extrapolation.CLAMP),
    transform: [
      { translateX: x.get() },
      { translateY: y.get() + level.get() * 34 },
      { rotate: `${(x.get() / width) * 13}deg` },
      { scale: 1 - level.get() * 0.055 },
    ],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [20, width * 0.25], [0, 1], Extrapolation.CLAMP) }));
  const no = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-width * 0.25, -20], [1, 0], Extrapolation.CLAMP) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View aria-hidden={depth > 0} pointerEvents={depth ? 'none' : 'auto'}
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 34, borderRadius: radius.xl, backgroundColor: colors.surface }, shadow, card]}>
        <RecipePhoto recipe={recipe} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.xl }} />
        <Animated.View style={[{ position: 'absolute', top: 22, left: 22, transform: [{ rotate: '-10deg' }] }, yes]}><Chip label="Je garde" tone="matcha" /></Animated.View>
        <Animated.View style={[{ position: 'absolute', top: 22, right: 22, transform: [{ rotate: '10deg' }] }, no]}><Chip label="Pas ce soir" tone="rose" /></Animated.View>
        <PressableScale scaleTo={0.98} accessibilityLabel={`Ouvrir ${recipe.title}`} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })}
          style={{ position: 'absolute', left: 14, right: 14, bottom: 14, borderRadius: radius.lg, backgroundColor: colors.bar, padding: 18, gap: 8 }}>
          <AppText variant="h2">{recipe.title}</AppText>
          {recipe.pitch ? <AppText variant="caption" numberOfLines={2} style={{ fontSize: 14 }}>{recipe.pitch}</AppText> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 2 }}>
            {recipe.minutes ? <Chip label={duration(recipe.minutes)} tone="butter" /> : null}
            {recipe.price !== null ? <Chip label={`${euros(recipe.price)} / pers.`} tone="matcha" /> : null}
            {recipe.protein !== null ? <Chip label={`${recipe.protein}\u00A0g de protéines`} tone="lav" /> : null}
          </View>
        </PressableScale>
      </Animated.View>
    </GestureDetector>
  );
}

function Bilan({ kept }: { kept: Recipe[] }) {
  const { profile } = useAuth();
  const pantry = usePantry();
  const n = kept.length;
  const photo = n > 4 ? 66 : 88;

  function shop() {
    kept.forEach((r) => {
      const servings = profile && profile.household_size > 1 && !r.tags.includes('sucre') ? profile.household_size : r.servings;
      addFromRecipe(r.id, r.ingredients.filter((i) => !(isStaple(i) && inPantry(pantry, i.name))).map((i) => scale(i, servings / r.servings)));
    });
    haptics.success();
    router.dismissTo('/courses');
  }

  return (
    <View style={{ flex: 1, gap: 14 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 22, paddingVertical: 10 }}>
      <Animated.View entering={FadeInDown.springify().damping(14)} style={{ alignItems: 'center', gap: 10 }}>
        <Brocco mood={n ? 'joy' : 'wave'} size={n > 4 ? 112 : 140} label="" playful />
        <AppText variant="title" style={{ textAlign: 'center' }}>{n ? `${n} recette${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}` : 'Rien ce soir\u00A0?'}</AppText>
        <AppText variant="caption" style={{ textAlign: 'center', fontSize: 15, lineHeight: 21 }}>{n ? 'Brocco peut tout mettre dans ta liste, quantités additionnées.' : 'Demain, Brocco te propose d’autres idées.'}</AppText>
      </Animated.View>
      {n ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {kept.map((r, i) => (
            <Animated.View key={r.id} entering={FadeInDown.delay(140 + i * 70).springify().damping(14)}>
              <PressableScale accessibilityLabel={`Ouvrir ${r.title}`} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: r.id } })}>
                <RecipePhoto recipe={r} style={{ width: photo, height: photo, borderRadius: photo * 0.3, borderWidth: 4, borderColor: colors.white }} />
              </PressableScale>
            </Animated.View>
          ))}
        </View>
      ) : null}
      </ScrollView>
      <View style={{ gap: 10 }}>
        {n ? <Button label="Tout ajouter aux courses" icon={ShoppingCart} onPress={shop} /> : null}
        <Button variant={n ? 'secondary' : 'primary'} label="Retour au carnet" icon={ArrowRight} onPress={close} />
      </View>
      {n ? <Confetti /> : null}
    </View>
  );
}
