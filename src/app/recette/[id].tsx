import { useEffect, useState } from 'react';
import { Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CalendarPlus, Check, ChevronLeft, PencilLine, ShoppingCart, Timer } from 'lucide-react-native';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, {
  Easing, Extrapolation, FadeIn, FadeOut, interpolate, interpolateColor, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { Appear, AppText, Button, IconButton, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { PhotoShade } from '@/components/PhotoShade';
import { BagDrop } from '@/components/recettes/BagDrop';
import { foodsOf } from '@/components/recettes/food';
import { HeartButton } from '@/components/recettes/HeartButton';
import { PlanSheet } from '@/components/recettes/PlanSheet';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { Stepper } from '@/components/recettes/Stepper';
import { useAuth } from '@/lib/auth';
import { clock, goToStep, isFresh, startCooking, useCooking } from '@/lib/cooking';
import { addFromRecipe, recipeItemState, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { siteOf } from '@/lib/importRecipe';
import { formatAmount, scale, type Ingredient } from '@/lib/quantities';
import { duration, euros, findRecipe, inPantry, servingsFor, isStaple, timesCooked, togglePantry, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { veganSwap } from '@/lib/veganCheck';
import { colors, fonts, shadow, springs } from '@/theme/theme';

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
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const HERO = Math.round(Math.min(600, height * (recipe.photo ? 0.64 : 0.52)));
  // Sans photo, le fond est beige : le titre s'écrit en encre, sans dégradé.
  const onHero = recipe.photo ? colors.white : colors.ink;
  const { profile } = useAuth();
  const courses = useCourses();
  const pantry = usePantry();
  const cooking = useCooking();
  const [now] = useState(() => Date.now());
  const resumable = cooking?.recipeId === recipe.id && isFresh(cooking, now) ? cooking : null;

  const household = servingsFor(recipe, profile?.household_size);
  const [picked, setServings] = useState<number | null>(null);
  const servings = picked ?? resumable?.servings ?? household;
  const [have, setHave] = useState<string[]>([]);
  const [planning, setPlanning] = useState(false);
  const [added, setAdded] = useState<Ingredient[] | null>(null);

  const ingredients = recipe.ingredients.map((i) => scale(i, servings / recipe.servings));
  const owned = (i: Ingredient) => (isStaple(i) ? inPantry(pantry, i.name) : have.includes(i.name));
  const missing = ingredients.filter((i) => !owned(i));
  const states = missing.map((i) => ({ i, state: recipeItemState(courses, recipe.id, i) }));
  const toAdd = states.filter((s) => s.state === 'absent').length;
  const toSync = states.filter((s) => s.state !== 'a-jour').map((s) => s.i);
  const vegan = !recipe.ingredients.some((i) => veganSwap(i.name));

  const cart = !recipe.ingredients.length || !missing.length
    ? { label: 'Tu as tout', disabled: true, onPress: undefined }
    : !toSync.length
      ? { label: 'Voir ma liste', disabled: false, onPress: () => router.navigate('/courses') }
      : {
          label: toAdd ? (width < 360 ? `Courses + ${toAdd}` : `+ ${toAdd} aux courses`) : 'Mettre à jour', disabled: false,
          onPress: () => {
            addFromRecipe(recipe.id, toSync);
            haptics.success();
            setAdded(toSync);
          },
        };

  function cook(step?: number) {
    startCooking(recipe.id, servings);
    if (step !== undefined) goToStep(step);
    router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } });
  }

  const y = useSharedValue(0);
  // La photo arrive un peu trop près, puis se pose.
  const settle = useSharedValue(reduced ? 1 : 1.14);
  useEffect(() => settle.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })), [settle]);
  const onScroll = useAnimatedScrollHandler((e) => y.set(e.contentOffset.y));
  const photo = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(y.get(), [-HERO, 0, HERO], [-HERO / 2, 0, HERO * 0.42]) },
      { scale: interpolate(y.get(), [-HERO, 0], [2, 1], Extrapolation.CLAMP) * settle.get() },
    ],
  }));
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [HERO - 130, HERO - 80], [0, 1], Extrapolation.CLAMP) }));
  // L'heure et la batterie restent lisibles : blanches sur la photo, noires ensuite.
  const [past, setPast] = useState(false);
  useAnimatedReaction(() => y.get() > HERO - 100, (now_, before) => {
    if (now_ !== before) scheduleOnRN(setPast, now_);
  });

  const kind = [
    recipe.ingredients.length ? (!vegan ? 'À véganiser' : recipe.source === 'catalogue' ? '100 % vegan' : 'Rien d’animal repéré') : null,
    cooked ? `cuisinée ${cooked}\u00A0fois` : null,
  ].filter(Boolean).join('  ·  ');
  const stats = [
    recipe.minutes ? { value: duration(recipe.minutes), label: 'en tout' } : null,
    recipe.price !== null ? { value: euros(recipe.price * servings), label: `pour ${servings}, estimé` } : null,
    recipe.protein !== null ? { value: `${recipe.protein}\u00A0g`, label: 'de protéines' } : null,
  ].filter((s) => s !== null);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {focused ? <StatusBar style={past || !recipe.photo ? 'dark' : 'light'} /> : null}
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 126 }}>
        <View style={{ height: HERO }}>
          <Animated.View style={[{ width, height: HERO }, photo]}>
            <RecipePhoto instant recipe={recipe} iconSize={Math.min(width * 0.6, HERO * 0.48)} style={{ flex: 1, paddingBottom: recipe.photo ? 0 : HERO * 0.3 }} />
            {recipe.photo ? <PhotoShade from={0.42} /> : null}
          </Animated.View>
          <Appear style={{ position: 'absolute', left: 22, right: 22, bottom: 58, gap: 7 }}>
            {kind ? <AppText variant="label" style={{ color: onHero, opacity: 0.86 }}>{kind}</AppText> : null}
            <AppText variant="display" accessibilityRole="header" numberOfLines={5} style={{ color: onHero, fontSize: recipe.title.length > 44 ? 32 : 40, lineHeight: recipe.title.length > 44 ? 35 : 42, letterSpacing: -1.6 }}>{recipe.title}</AppText>
          </Appear>
        </View>

        <View style={{ marginTop: -34, paddingTop: 28, paddingHorizontal: 22, gap: 34, backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34 }}>
          <Appear index={1} style={{ gap: 22 }}>
            {recipe.pitch ? <AppText style={{ fontSize: 18, lineHeight: 26 }}>{recipe.pitch}</AppText> : null}
            {recipe.link ? (
              <PressableScale accessibilityLabel={`Voir la page d’origine sur ${siteOf(recipe.link)}`} hitSlop={10} onPress={() => void Linking.openURL(recipe.link!)}>
                <AppText variant="label" style={{ color: colors.muted }}>D’après <AppText variant="label" style={{ color: colors.green }}>{siteOf(recipe.link)}</AppText></AppText>
              </PressableScale>
            ) : null}
            {stats.length ? (
              <View style={{ flexDirection: 'row' }}>
                {stats.map((s, i) => (
                  <View key={s.label} accessible style={{ flex: 1, paddingLeft: i ? 14 : 0, borderLeftWidth: i ? 1 : 0, borderColor: colors.hairline }}>
                    <Animated.View key={s.value} entering={FadeIn.duration(240)}>
                      <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.9, fontVariant: ['tabular-nums'] }}>{s.value}</AppText>
                    </Animated.View>
                    <AppText variant="caption" numberOfLines={1}>{s.label}</AppText>
                  </View>
                ))}
              </View>
            ) : null}
          </Appear>

          {ingredients.length ? (
            <Appear index={2}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ flex: 1 }}>
                  <AppText variant="h2" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>Ingrédients</AppText>
                  <AppText variant="caption">Pour {servings} portion{servings > 1 ? 's' : ''}{'\n'}Coche ce que tu as</AppText>
                </View>
                <Stepper value={servings} onChange={setServings} label="Portions" max={24} valueWidth={40} />
              </View>
              {ingredients.map((i, k) => (
                <IngredientRow key={`${i.name}-${k}`} ingredient={i} first={k === 0} index={k} owned={owned(i)} listed={!owned(i) && recipeItemState(courses, recipe.id, i) === 'a-jour'}
                  onToggle={() => (isStaple(i) ? togglePantry(i.name) : setHave((h) => (h.includes(i.name) ? h.filter((n) => n !== i.name) : [...h, i.name])))} />
              ))}
            </Appear>
          ) : null}

          {recipe.steps.length ? (
            <Appear index={3}>
              <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8, marginBottom: 4 }}>Préparation</AppText>
              {recipe.steps.map((s, k) => (
                <PressableScale key={k} accessibilityLabel={`Étape ${k + 1}. ${s.text}`} accessibilityHint="Ouvre le mode cuisine à cette étape" onPress={() => cook(k)} scaleTo={0.985}
                  style={{ flexDirection: 'row', gap: 14, paddingVertical: 18, borderTopWidth: k ? 1 : 0, borderColor: colors.hairline }}>
                  <AppText style={{ fontFamily: fonts.black, fontSize: 32, lineHeight: 34, letterSpacing: -1.2, minWidth: 30, color: colors.green }}>{k + 1}</AppText>
                  <View style={{ flex: 1, gap: 7, paddingTop: 5 }}>
                    <AppText style={{ fontSize: 16.5, lineHeight: 24 }}>{s.text}</AppText>
                    {s.seconds ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Timer size={15} color={colors.muted} strokeWidth={2.5} />
                        <AppText variant="label" style={{ color: colors.muted }}>{s.seconds % 60 ? clock(s.seconds) : duration(s.seconds / 60)}</AppText>
                      </View>
                    ) : null}
                  </View>
                </PressableScale>
              ))}
            </Appear>
          ) : null}
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 64, paddingTop: insets.top, paddingHorizontal: 76, backgroundColor: colors.bg, borderBottomWidth: 1, borderColor: colors.hairline, justifyContent: 'center' }, bar]}>
        <AppText variant="label" numberOfLines={1} importantForAccessibility="no" style={{ textAlign: 'center', fontSize: 16 }}>{recipe.title}</AppText>
      </Animated.View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 10, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton icon={ChevronLeft} label="Retour" bg={colors.bar} onPress={back} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <IconButton icon={CalendarPlus} label="Mettre dans ma semaine" bg={colors.bar} onPress={() => setPlanning(true)} />
        {recipe.source === 'manuel'
          ? <IconButton icon={PencilLine} label="Modifier la recette" bg={colors.bar} onPress={() => router.push({ pathname: '/recette/nouvelle', params: { id: recipe.id } })} />
          : <HeartButton id={recipe.id} title={recipe.title} saved={saved} />}
        </View>
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 4, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.hairline }}>
        {recipe.ingredients.length ? <Button variant="secondary" label={cart.label} disabled={cart.disabled} onPress={cart.onPress} haptic={false} style={{ flex: 1, paddingHorizontal: 8 }} /> : null}
        {recipe.steps.length ? <Button label={resumable && resumable.step > 0 ? 'Reprendre' : 'Cuisiner'} onPress={() => cook()} style={[{ flex: 1, paddingHorizontal: 8 }, shadow]} /> : null}
      </View>

      <PlanSheet recipe={planning ? recipe : null} onClose={() => setPlanning(false)} />

      <Sheet visible={added !== null} onClose={() => setAdded(null)} label="Ajouté aux courses">
        <View style={{ alignItems: 'center' }}>
          <View style={{ marginTop: -124 }}><BagDrop size={208} foods={foodsOf(added ?? [])} /></View>
          <AppText variant="display" adjustsFontSizeToFit numberOfLines={1} style={{ textAlign: 'center' }}>{'C’est noté\u00A0!'}</AppText>
          <AppText accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 6, color: colors.muted, fontSize: 16, lineHeight: 23 }}>{added?.length === 1 ? 'Un ingrédient est à jour dans ta liste.' : `${added?.length} ingrédients, rangés par rayon.`}</AppText>
          <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 26 }}>
            <Button label="Voir ma liste" onPress={() => { setAdded(null); router.navigate('/courses'); }} />
            <Button variant="secondary" label="Rester sur la recette" onPress={() => setAdded(null)} />
          </View>
        </View>
      </Sheet>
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
      style={{ minHeight: 58, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: first ? 0 : 1, borderColor: colors.hairline }}>
      <Animated.View style={[{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, box]}>
        <Animated.View style={tick}><Check size={15} color={colors.white} strokeWidth={3.6} /></Animated.View>
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, text]}>
        <AppText variant="label" style={{ fontSize: 16.5, lineHeight: 22 }}>{ingredient.name}</AppText>
        {owned && isStaple(ingredient) ? <Animated.View entering={FadeIn}><AppText variant="caption" style={{ fontSize: 12 }}>Toujours dans ton placard</AppText></Animated.View> : null}
      </Animated.View>
      {listed ? (
        <Animated.View entering={ZoomIn.delay(index * 40).duration(260)} exiting={FadeOut.duration(120)}>
          <ShoppingCart size={17} color={colors.green} strokeWidth={2.6} />
        </Animated.View>
      ) : null}
      {amount ? <Animated.View key={amount} entering={FadeIn.duration(260)}><AppText variant="label" style={{ fontSize: 15.5, color: colors.muted }}>{amount}</AppText></Animated.View> : null}
    </Pressable>
  );
}
