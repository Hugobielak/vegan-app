import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Heart, X } from 'lucide-react-native';
import Animated, { Extrapolation, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AppText, Button, IconButton, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { PhotoShade } from '@/components/PhotoShade';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { useAuth } from '@/lib/auth';
import { addFromRecipe } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { scale } from '@/lib/quantities';
import { duration, euros, ideasOfTheDay, inPantry, isStaple, keepRecipe, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { colors, lift, shadow, springs } from '@/theme/theme';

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
          <AppText variant="label" accessibilityRole="header" style={{ flex: 1, fontSize: 16 }}>{at < deck.length ? 'Les idées du jour' : ''}</AppText>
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
    <PressableScale accessibilityLabel={label} onPress={onPress} haptic={false} scaleTo={0.88} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, shadow]}>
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

  // Relâcher la carte après l'avoir fait glisser ne doit pas ouvrir la recette.
  const open = () => {
    if (Math.abs(x.get()) < 6) router.push({ pathname: '/recette/[id]', params: { id: recipe.id } });
  };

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

  const facts = [recipe.minutes ? duration(recipe.minutes) : null, recipe.price !== null ? `${euros(recipe.price)} par personne` : null, recipe.protein !== null ? `${recipe.protein}\u00A0g de protéines` : null].filter(Boolean).join('  ·  ');
  return (
    <GestureDetector gesture={pan}>
      <Animated.View aria-hidden={depth > 0} pointerEvents={depth ? 'none' : 'auto'}
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 34, borderRadius: 40, backgroundColor: colors.photoShade }, lift, card]}>
        <View style={{ flex: 1, borderRadius: 40, overflow: 'hidden' }}>
          <RecipePhoto recipe={recipe} iconSize={200} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <PhotoShade from={0.4} />
          <Animated.View style={[{ position: 'absolute', top: 30, left: 26, transform: [{ rotate: '-7deg' }] }, yes]}><Stamp label="Je garde" bg={colors.green} /></Animated.View>
          <Animated.View style={[{ position: 'absolute', top: 30, right: 26, transform: [{ rotate: '7deg' }] }, no]}><Stamp label="Pas ce soir" bg={colors.ink} /></Animated.View>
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

const Stamp = ({ label, bg }: { label: string; bg: string }) => (
  <View style={{ height: 48, borderRadius: 24, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: bg }}>
    <AppText variant="h2" style={{ color: colors.white }}>{label}</AppText>
  </View>
);

/** Position de chaque tirage dans l'éventail de fin. */
const FAN = [[0, 0, -7], [1, 0.12, 5], [0.5, 0.62, -2], [0.02, 0.72, 6], [1, 0.8, -6]] as const;

function Bilan({ kept }: { kept: Recipe[] }) {
  const { profile } = useAuth();
  const pantry = usePantry();
  const n = kept.length;
  const { width, height } = useWindowDimensions();

  function shop() {
    kept.forEach((r) => {
      const servings = profile && profile.household_size > 1 && !r.tags.includes('sucre') ? profile.household_size : r.servings;
      addFromRecipe(r.id, r.ingredients.filter((i) => !(isStaple(i) && inPantry(pantry, i.name))).map((i) => scale(i, servings / r.servings)));
    });
    haptics.success();
    router.dismissTo('/courses');
  }

  const facts = n ? 'Brocco peut tout mettre dans ta liste de courses. Il additionne les quantités.' : 'Demain, Brocco te propose d’autres idées.';
  const area = Math.min(height * 0.38, 330);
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
        <AppText variant="display">{n ? `${n} recette${n > 1 ? 's' : ''}\ngardée${n > 1 ? 's' : ''}` : 'Rien ce soir\u00A0?'}</AppText>
        <AppText style={{ color: colors.muted, fontSize: 16, lineHeight: 23 }}>{facts}</AppText>
        <View style={{ gap: 10, marginTop: 14 }}>
          {n ? <Button label="Tout ajouter aux courses" onPress={shop} /> : null}
          <Button variant={n ? 'secondary' : 'primary'} label="Retour au carnet" onPress={close} />
        </View>
      </Animated.View>
    </View>
  );
}
