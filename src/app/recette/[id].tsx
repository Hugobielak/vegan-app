import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Check, ChevronLeft, PencilLine, Play, RefreshCw, ShoppingCart, Timer } from 'lucide-react-native';
import Animated, {
  Extrapolation, FadeIn, FadeInDown, FadeOut, FadeOutDown, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { Appear, AppText, Button, Card, Chip, IconButton, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { HeartButton } from '@/components/recettes/HeartButton';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { Stepper } from '@/components/recettes/Stepper';
import { useAuth } from '@/lib/auth';
import { clock, goToStep, isFresh, startCooking, useCooking } from '@/lib/cooking';
import { addFromRecipe, recipeItemState, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { formatAmount, scale, type Ingredient } from '@/lib/quantities';
import { duration, euros, findRecipe, inPantry, isStaple, timesCooked, togglePantry, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { veganSwap } from '@/lib/veganCheck';
import { colors, fonts, radius, shadow, springs } from '@/theme/theme';

export default function RecettePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const carnet = useCarnet();
  const recipe = findRecipe(carnet, id);
  const insets = useSafeAreaInsets();
  if (recipe) return <Fiche key={recipe.id} recipe={recipe} saved={carnet.saved.includes(recipe.id)} cooked={timesCooked(carnet, recipe.id)} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
      <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 80 }}>
        <Brocco mood="wow" size={130} label="" playful />
        <AppText variant="h2">Cette recette n’est plus là</AppText>
      </View>
    </View>
  );
}

const back = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

function Fiche({ recipe, saved, cooked }: { recipe: Recipe; saved: boolean; cooked: number }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // La photo laisse toujours voir le titre ; sans photo, l'en-tête reste discret.
  const HERO = Math.round(recipe.photo ? Math.min(380, height * 0.45) : 230);
  const { profile } = useAuth();
  const courses = useCourses();
  const pantry = usePantry();
  const cooking = useCooking();
  const [now] = useState(() => Date.now());
  const resumable = cooking?.recipeId === recipe.id && isFresh(cooking, now) ? cooking : null;

  // Un plat se règle sur la taille du foyer ; un gâteau garde ses parts.
  const household = profile && profile.household_size > 1 && !recipe.tags.includes('sucre') ? profile.household_size : recipe.servings;
  const [picked, setServings] = useState<number | null>(null);
  const servings = picked ?? resumable?.servings ?? household;
  const [have, setHave] = useState<string[]>([]);
  const [added, setAdded] = useState<number | null>(null);

  const ingredients = recipe.ingredients.map((i) => scale(i, servings / recipe.servings));
  const owned = (i: Ingredient) => (isStaple(i) ? inPantry(pantry, i.name) : have.includes(i.name));
  const missing = ingredients.filter((i) => !owned(i));
  const states = missing.map((i) => ({ i, state: recipeItemState(courses, recipe.id, i) }));
  const toAdd = states.filter((s) => s.state === 'absent').length;
  const toSync = states.filter((s) => s.state !== 'a-jour').map((s) => s.i);
  const vegan = !recipe.ingredients.some((i) => veganSwap(i.name));

  useEffect(() => {
    if (added === null) return;
    const id = setTimeout(() => setAdded(null), 2600);
    return () => clearTimeout(id);
  }, [added]);

  const cart = !recipe.ingredients.length || !missing.length
    ? { label: 'Tu as tout', icon: Check, disabled: true, onPress: undefined }
    : !toSync.length
      ? { label: 'Voir ma liste', icon: ArrowRight, disabled: false, onPress: () => router.navigate('/courses') }
      : {
          label: toAdd ? (width < 360 ? `Courses + ${toAdd}` : `+ ${toAdd} aux courses`) : 'Mettre à jour', icon: toAdd ? ShoppingCart : RefreshCw, disabled: false,
          onPress: () => {
            addFromRecipe(recipe.id, toSync);
            haptics.success();
            setAdded(toSync.length);
          },
        };

  function cook(step?: number) {
    startCooking(recipe.id, servings);
    if (step !== undefined) goToStep(step);
    router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } });
  }

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => y.set(e.contentOffset.y));
  const photo = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(y.get(), [-HERO, 0, HERO], [-HERO / 2, 0, HERO * 0.42]) },
      { scale: interpolate(y.get(), [-HERO, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [HERO - 130, HERO - 70], [0, 1], Extrapolation.CLAMP) }));

  const stats = [
    recipe.minutes ? { value: duration(recipe.minutes), label: 'Temps' } : null,
    recipe.price !== null ? { value: euros(recipe.price * servings), label: 'Coût estimé' } : null,
    recipe.protein !== null ? { value: `${recipe.protein}\u00A0g`, label: 'Protéines / pers.' } : null,
  ].filter((s) => s !== null);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <View style={{ height: HERO, overflow: 'visible' }}>
          <Animated.View style={[{ width, height: HERO }, photo]}>
            <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
              <RecipePhoto recipe={recipe} iconSize={76} style={{ flex: 1 }} />
            </Animated.View>
          </Animated.View>
        </View>

        <View style={{ marginTop: -34, paddingTop: 22, paddingHorizontal: 20, gap: 18, backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}>
          <Appear style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {!recipe.ingredients.length ? null : <Chip label={!vegan ? 'À véganiser' : recipe.source === 'catalogue' ? '100 % vegan' : 'Rien d’animal repéré'} tone={vegan ? 'matcha' : 'rose'} />}
              {stats.length === 1 && recipe.minutes ? <Chip label={duration(recipe.minutes)} tone="butter" /> : null}
              {recipe.tags.includes('budget') ? <Chip label="Petit budget" tone="butter" /> : null}
              {recipe.tags.includes('proteine') ? <Chip label="Protéinée" tone="lav" /> : null}
              {cooked ? <Chip label={`Cuisinée ${cooked}\u00A0fois`} tone="surface" /> : null}
            </View>
            <AppText variant="title" accessibilityRole="header">{recipe.title}</AppText>
            {recipe.pitch ? <AppText variant="caption" style={{ fontSize: 15, lineHeight: 21 }}>{recipe.pitch}</AppText> : null}
          </Appear>

          {stats.length > 1 ? (
            <Appear index={1} style={{ flexDirection: 'row', gap: 9 }}>
              {stats.map((s) => (
                <Card key={s.label} accessible style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6, paddingVertical: 13, borderRadius: 22 }}>
                  <Animated.View key={s.value} entering={FadeIn.duration(220)}>
                    <AppText numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.black, fontSize: 18, lineHeight: 24 }}>{s.value}</AppText>
                  </Animated.View>
                  <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 12 }}>{s.label}</AppText>
                </Card>
              ))}
            </Appear>
          ) : null}

          <Appear index={2}>
            <Card tone="lav" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderRadius: 24 }}>
              <AppText variant="label" style={{ flex: 1, fontSize: 16 }}>Portions</AppText>
              <Stepper value={servings} onChange={setServings} label="Portions" max={24} />
            </Card>
          </Appear>

          {ingredients.length ? (
            <Appear index={3} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <AppText variant="h2" accessibilityRole="header">Ingrédients</AppText>
                <AppText variant="caption">Coche ce que tu as</AppText>
              </View>
              <Card style={{ padding: 0 }}>
                {ingredients.map((i, k) => (
                  <IngredientRow key={`${i.name}-${k}`} ingredient={i} first={k === 0} index={k} owned={owned(i)} listed={!owned(i) && recipeItemState(courses, recipe.id, i) === 'a-jour'}
                    onToggle={() => (isStaple(i) ? togglePantry(i.name) : setHave((h) => (h.includes(i.name) ? h.filter((n) => n !== i.name) : [...h, i.name])))} />
                ))}
              </Card>
            </Appear>
          ) : null}

          {recipe.steps.length ? (
            <Appear index={4} style={{ gap: 10 }}>
              <AppText variant="h2" accessibilityRole="header">Préparation</AppText>
              {recipe.steps.map((s, k) => (
                <PressableScale key={k} accessibilityLabel={`Étape ${k + 1}. ${s.text}`} accessibilityHint="Ouvre le mode cuisine à cette étape" onPress={() => cook(k)} scaleTo={0.98}>
                  <Card style={{ flexDirection: 'row', gap: 14, borderRadius: 24 }}>
                    <View style={{ width: 32, height: 32, borderRadius: 12, backgroundColor: colors.butter, alignItems: 'center', justifyContent: 'center' }}>
                      <AppText style={{ fontFamily: fonts.black, color: colors.butterInk }}>{k + 1}</AppText>
                    </View>
                    <View style={{ flex: 1, gap: 8, paddingTop: 5 }}>
                      <AppText>{s.text}</AppText>
                      {s.seconds ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                          <Timer size={15} color={colors.green} strokeWidth={2.5} />
                          <AppText variant="label" style={{ fontSize: 13, color: colors.green }}>{clock(s.seconds)}</AppText>
                        </View>
                      ) : null}
                    </View>
                  </Card>
                </PressableScale>
              ))}
            </Appear>
          ) : null}
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 64, paddingTop: insets.top, paddingHorizontal: 76, backgroundColor: colors.surface, justifyContent: 'center' }, shadow, bar]}>
        <AppText variant="label" numberOfLines={1} importantForAccessibility="no" style={{ textAlign: 'center', fontSize: 16 }}>{recipe.title}</AppText>
      </Animated.View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 10, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton icon={ChevronLeft} label="Retour" bg={colors.bar} onPress={back} />
        {recipe.source === 'manuel'
          ? <IconButton icon={PencilLine} label="Modifier la recette" bg={colors.bar} onPress={() => router.push({ pathname: '/recette/nouvelle', params: { id: recipe.id } })} />
          : <HeartButton id={recipe.id} title={recipe.title} saved={saved} />}
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        {added !== null ? (
          <Animated.View entering={FadeInDown.springify().damping(14)} exiting={FadeOutDown.duration(180)} accessibilityLiveRegion="polite" style={{ alignItems: 'center', marginBottom: 10 }}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.matcha, borderRadius: radius.pill, paddingLeft: 10, paddingRight: 18, height: 54 }, shadow]}>
              <Brocco mood="joy" size={38} label="" />
              <AppText variant="label" style={{ color: colors.green }}>{added > 1 ? `${added} ingrédients rangés par rayon` : 'C’est dans ta liste'}</AppText>
            </View>
          </Animated.View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 4, backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
          <Button key={cart.label} variant="secondary" label={cart.label} icon={cart.icon} disabled={cart.disabled} onPress={cart.onPress} haptic={false} style={{ flex: 1.3, paddingHorizontal: 8 }} />
          {recipe.steps.length ? <Button label={resumable && resumable.step > 0 ? 'Reprendre' : 'Cuisiner'} icon={Play} onPress={() => cook()} style={{ flex: 1, paddingHorizontal: 10 }} /> : null}
        </View>
      </View>
    </View>
  );
}

function IngredientRow({ ingredient, first, index, owned, listed, onToggle }: { ingredient: Ingredient; first: boolean; index: number; owned: boolean; listed: boolean; onToggle: () => void }) {
  const on = useSharedValue(owned ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    on.set(withTiming(owned ? 1 : 0, { duration: 180 }));
  }, [on, owned]);
  const box = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.white, colors.green]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.faint, colors.green]),
    transform: [{ scale: pop.get() }],
  }));
  const tick = useAnimatedStyle(() => ({ opacity: on.get(), transform: [{ scale: on.get() }] }));
  const text = useAnimatedStyle(() => ({ opacity: 1 - on.get() * 0.5 }));
  const amount = formatAmount(ingredient);
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={owned} accessibilityLabel={`${ingredient.name}${amount ? `, ${amount}` : ''}${listed ? ', dans ta liste de courses' : ''}`}
      onPress={() => {
        haptics.select();
        pop.set(withSequence(withTiming(0.78, { duration: 80 }), withSpring(1, springs.pop)));
        onToggle();
      }}
      style={{ minHeight: 54, paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 13, borderTopWidth: first ? 0 : 1, borderColor: colors.line }}>
      <Animated.View style={[{ width: 26, height: 26, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, box]}>
        <Animated.View style={tick}><Check size={15} color={colors.white} strokeWidth={3.6} /></Animated.View>
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, text]}>
        <AppText variant="label" style={{ fontSize: 15.5, lineHeight: 21 }}>{ingredient.name}</AppText>
        {owned && isStaple(ingredient) ? <Animated.View entering={FadeIn}><AppText variant="caption" style={{ fontSize: 12 }}>Toujours dans ton placard</AppText></Animated.View> : null}
      </Animated.View>
      {listed ? (
        <Animated.View entering={ZoomIn.delay(index * 45).springify().damping(12)} exiting={FadeOut.duration(120)} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.matcha, alignItems: 'center', justifyContent: 'center' }}>
          <ShoppingCart size={13} color={colors.green} strokeWidth={2.8} />
        </Animated.View>
      ) : null}
      {amount ? <Animated.View key={amount} entering={FadeIn.duration(260)}><AppText variant="caption" style={{ fontSize: 14 }}>{amount}</AppText></Animated.View> : null}
    </Pressable>
  );
}
