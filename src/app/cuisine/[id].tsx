import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Camera, Pause, Play, Plus, RotateCcw, Share2, Timer as TimerIcon, X } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { AppText, Button, IconButton, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { PhotoShade } from '@/components/PhotoShade';
import { Cocotte, COCOTTE_RATIO } from '@/components/recettes/Cocotte';
import { foodsOf } from '@/components/recettes/food';
import { HeartButton } from '@/components/recettes/HeartButton';
import { DishPoster } from '@/components/recettes/Posters';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { ShareSheet } from '@/components/ShareSheet';
import { addMinute, clearTimer, clock, goToStep, markRung, pauseTimer, resumeTimer, secondsLeft, startTimer, stopCooking, useCooking, useNow, type Timer } from '@/lib/cooking';
import { haptics } from '@/lib/haptics';
import { keepPhoto, photoSource } from '@/lib/photos';
import { formatAmount, scale } from '@/lib/quantities';
import { findRecipe, ingredientsOfStep, markCooked, photographCooked, useCarnet, type Recipe, type Step } from '@/lib/recipes';
import { colors, fonts, radius, springs } from '@/theme/theme';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

export default function CuisinePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const carnet = useCarnet();
  const cooking = useCooking();
  const [finished, setFinished] = useState(false);
  const recipe = findRecipe(carnet, id);
  if (!recipe) return <Redirect href="/carnet" />;
  if (finished) return <Fini recipe={recipe} total={carnet.cooked.length} shot={carnet.cooked.find((k) => k.id === recipe.id)?.photo ?? null} saved={carnet.saved.includes(recipe.id)} />;
  if (cooking?.recipeId !== id || !recipe.steps.length) return <Redirect href={{ pathname: '/recette/[id]', params: { id } }} />;
  return (
    <Cuisine recipe={recipe} servings={cooking.servings} step={Math.min(cooking.step, recipe.steps.length - 1)} timers={cooking.timers}
      onFinish={() => {
        markCooked(recipe.id);
        setFinished(true);
        stopCooking();
      }} />
  );
}

function Segment({ state }: { state: 'fait' | 'ici' | 'apres' }) {
  const fill = useSharedValue(state === 'apres' ? 0 : 1);
  useEffect(() => {
    fill.set(withTiming(state === 'apres' ? 0 : 1, { duration: 320 }));
  }, [fill, state]);
  const style = useAnimatedStyle(() => ({ width: `${Math.min(100, Math.max(0, fill.get() * 100))}%` }));
  return (
    <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.green }, style]} />
    </View>
  );
}

function Cuisine({ recipe, servings, step, timers, onFinish }: { recipe: Recipe; servings: number; step: number; timers: Timer[]; onFinish: () => void }) {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const now = useNow(timers.some((t) => t.endsAt !== null && !t.rung));
  const last = step === recipe.steps.length - 1;
  const ended = timers.find((t) => t.endsAt !== null && secondsLeft(t, now) === 0);
  const others = timers.filter((t) => t.step !== step && t !== ended);
  const here = timers.find((t) => t.step === step);
  const seconds = recipe.steps[step].seconds;

  // Tout ce qui a été cité depuis la première étape est dans la cocotte.
  const poured = recipe.steps.slice(0, step + 1).flatMap((s) => ingredientsOfStep(recipe, s.text)).filter((i, k, all) => all.findIndex((o) => o.name === i.name) === k);
  const foods = foodsOf(poured);
  const soup = poured.some((i) => i.unit === 'cl' || i.unit === 'l' || i.unit === 'ml');
  const hop = useSharedValue(0);
  const potWidth = Math.min(width - 24, height * 0.4, 400);
  const touchPot = () => {
    hop.set(withSequence(withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withSpring(0, springs.pop)));
    if (!seconds) return haptics.tap();
    if (!here) startTimer(step, seconds);
    else if (here.endsAt !== null) pauseTimer(step);
    else resumeTimer(step);
  };

  // Au premier affichage (et si l'écran change de taille), se placer sur l'étape en cours.
  const start = useRef(step);
  useEffect(() => {
    start.current = step;
  }, [step]);
  useEffect(() => {
    const id = requestAnimationFrame(() => pager.current?.scrollTo({ x: start.current * width, animated: false }));
    return () => cancelAnimationFrame(id);
  }, [width]);

  // Un minuteur fini fait vibrer le téléphone plusieurs fois, une seule fois par minuteur.
  const ringing = timers.find((t) => t.endsAt !== null && !t.rung && secondsLeft(t, now) === 0)?.step;
  useEffect(() => {
    if (ringing === undefined) return;
    markRung(ringing);
    [0, 450, 900, 1350].forEach((d) => setTimeout(haptics.warning, d));
  }, [ringing]);

  const go = (to: number) => {
    goToStep(to);
    pager.current?.scrollTo({ x: to * width, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 10 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 10, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton icon={X} label="Quitter, je reprendrai plus tard" onPress={leave} />
          <View style={{ flex: 1 }}>
            <AppText variant="label" numberOfLines={1} style={{ fontSize: 15.5 }}>{recipe.title}</AppText>
            <AppText variant="caption">Étape {step + 1} sur {recipe.steps.length}</AppText>
          </View>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel="Avancement" accessibilityValue={{ min: 1, max: recipe.steps.length, now: step + 1 }} style={{ flexDirection: 'row', gap: 5 }}>
          {recipe.steps.map((_, i) => <Segment key={i} state={i < step ? 'fait' : i === step ? 'ici' : 'apres'} />)}
        </View>
      </View>

      <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ flex: 1 }}
        onMomentumScrollEnd={(e) => {
          const to = Math.round(e.nativeEvent.contentOffset.x / width);
          if (to !== step && to >= 0 && to < recipe.steps.length) {
            haptics.select();
            goToStep(to);
          }
        }}>
        {recipe.steps.map((s, i) => (
          <View key={i} aria-hidden={i !== step} style={{ width }}>
            <Page recipe={recipe} step={s} factor={servings / recipe.servings} />
          </View>
        ))}
      </ScrollView>

      <PotTimer label={seconds ? null : 'Remuer la cocotte'} seconds={seconds} timer={here} now={now} step={step} width={potWidth} onPress={touchPot}>
        <Cocotte width={potWidth} foods={foods} soup={soup} simmering={!!here && here.endsAt !== null} hop={hop} />
      </PotTimer>

      {others.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 10 }}>
          {others.map((t) => {
            const left = secondsLeft(t, now);
            return (
              <Animated.View key={t.step} entering={FadeInDown.duration(300)} exiting={FadeOut.duration(120)} layout={LinearTransition}>
                <PressableScale accessibilityLabel={`Minuteur de l’étape ${t.step + 1}, reste ${clock(left)}`} onPress={() => go(t.step)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line }}>
                  <TimerIcon size={16} color={colors.green} strokeWidth={2.6} />
                  <AppText variant="label" style={{ fontVariant: ['tabular-nums'] }}>Étape {t.step + 1} · {clock(left)}</AppText>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <Button variant="secondary" label="" icon={ArrowLeft} accessibilityLabel="Étape précédente" disabled={step === 0} onPress={() => go(step - 1)} style={{ width: 64, height: 64, paddingHorizontal: 0, gap: 0 }} />
        <Button label={last ? 'C’est prêt\u00A0!' : 'Étape suivante'} onPress={() => (last ? onFinish() : go(step + 1))} style={{ flex: 1, height: 64 }} />
      </View>

      <Sheet visible={!!ended} onClose={() => ended && clearTimer(ended.step)} label="Minuteur terminé">
        {ended ? (
          <View style={{ alignItems: 'center' }}>
            <View style={{ marginTop: -128 }}><Brocco mood="joy" size={168} label="" /></View>
            <AppText variant="display" accessibilityLiveRegion="assertive" style={{ textAlign: 'center' }}>{'C’est prêt\u00A0!'}</AppText>
            <AppText numberOfLines={3} style={{ textAlign: 'center', marginTop: 6, color: colors.muted, fontSize: 16, lineHeight: 23 }}>{recipe.steps[ended.step]?.text}</AppText>
            <View style={{ flexDirection: 'row', alignSelf: 'stretch', gap: 10, marginTop: 26 }}>
              <Button variant="secondary" label="Encore 1 min" onPress={() => addMinute(ended.step)} style={{ flex: 1, paddingHorizontal: 8 }} />
              <Button label="C’est bon" onPress={() => clearTimer(ended.step)} style={{ flex: 1, paddingHorizontal: 8 }} />
            </View>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

function Page({ recipe, step, factor }: { recipe: Recipe; step: Step; factor: number }) {
  const used = ingredientsOfStep(recipe, step.text);
  // Lisible de loin quand c'est court, sans pousser les ingrédients hors de l'écran quand c'est long.
  const size = step.text.length > 190 ? 20 : step.text.length > 110 ? 24 : 29;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 20, gap: 20 }}>
      <AppText style={{ fontFamily: fonts.black, fontSize: size, lineHeight: Math.round(size * 1.27), letterSpacing: -size * 0.028 }}>{step.text}</AppText>
      {used.length ? (
        <View>
          {used.map((i, k) => {
            const amount = formatAmount(scale(i, factor));
            return (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: k === used.length - 1 ? 1 : 0, borderColor: colors.hairline }}>
                <AppText variant="label" style={{ flex: 1, fontSize: 16.5, lineHeight: 22 }}>{i.name}</AppText>
                {amount ? <AppText variant="label" style={{ fontSize: 16.5, color: colors.green }}>{amount}</AppText> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

/** La cocotte est le minuteur : le temps est écrit dessus, on la touche pour lancer ou mettre en pause. */
function PotTimer({ label, seconds, timer, now, step, width, onPress, children }: {
  label: string | null; seconds: number | null; timer: Timer | undefined; now: number; step: number; width: number; onPress: () => void; children: ReactNode;
}) {
  const left = timer ? secondsLeft(timer, now) : seconds ?? 0;
  const running = !!timer && timer.endsAt !== null;
  const action = !timer ? 'Lancer le minuteur' : running ? 'Mettre en pause' : 'Reprendre le minuteur';
  const Icon = running ? Pause : Play;
  const height = width * COCOTTE_RATIO;
  return (
    <View style={{ alignItems: 'center' }}>
      <PressableScale accessibilityLabel={label ?? `${action}, ${clock(left)}`} onPress={onPress} haptic={!!seconds} scaleTo={0.98} style={{ width, height }}>
        {children}
        {seconds ? (
          <Animated.View key={step} entering={FadeIn.delay(200).duration(300)} pointerEvents="none"
            style={{ position: 'absolute', zIndex: 1, left: 0, right: 0, top: height * 0.47, height: height * 0.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon size={width * 0.062} color={colors.ink} fill={colors.ink} />
            <AppText maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: width * (left >= 3600 ? 0.105 : 0.135), lineHeight: width * 0.16, letterSpacing: -1.6, fontVariant: ['tabular-nums'] }}>{clock(left)}</AppText>
          </Animated.View>
        ) : null}
      </PressableScale>
      {timer ? (
        <Animated.View entering={FadeIn.duration(240)} style={{ flexDirection: 'row', gap: 26, height: 36, alignItems: 'center', marginTop: -4 }}>
          <TextAction icon={Plus} label="1 min" hint="Ajouter une minute" onPress={() => addMinute(step)} />
          <TextAction icon={RotateCcw} label="Remettre à zéro" hint="Remettre à zéro" onPress={() => clearTimer(step)} />
        </Animated.View>
      ) : null}
    </View>
  );
}

function TextAction({ icon: Icon, label, hint, onPress }: { icon: typeof Play; label: string; hint: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={hint} onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40 }}>
      <Icon size={15} color={colors.muted} strokeWidth={2.8} />
      <AppText variant="label" style={{ fontSize: 15, color: colors.muted }}>{label}</AppText>
    </PressableScale>
  );
}

/** Fin de recette : la photo du plat prend tout l'écran, puis devient une affiche à partager. */
function Fini({ recipe, total, saved, shot }: { recipe: Recipe; total: number; saved: boolean; shot: string | null }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // La photo d'une cuisson précédente ne compte pas : on part toujours de la recette.
  const [taken, setTaken] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [failed, setFailed] = useState(false);
  const mine = taken && shot ? photoSource(shot) : null;
  useEffect(() => haptics.success(), []);

  async function shoot() {
    setFailed(false);
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    try {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      const result = granted ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      const uri = result.canceled ? null : result.assets?.[0]?.uri;
      if (!uri) return;
      photographCooked(recipe.id, await keepPhoto(uri));
      setTaken(true);
      haptics.success();
    } catch {
      setFailed(true);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.photoShade }}>
      <StatusBar style="light" />
      <Animated.View key={mine ? 'moi' : 'recette'} entering={FadeIn.duration(600)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        {mine ? <Image source={mine} style={{ flex: 1 }} contentFit="cover" accessibilityLabel="Ton plat" /> : <RecipePhoto recipe={recipe} iconSize={width * 0.7} style={{ flex: 1 }} />}
        <PhotoShade from={0.2} />
      </Animated.View>
      <View key={mine ? 'salve2' : 'salve1'} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '60%' }}><Confetti delay={260} /></View>
      {recipe.source === 'catalogue' ? <View style={{ position: 'absolute', right: 20, top: insets.top + 10 }}><HeartButton id={recipe.id} title={recipe.title} saved={saved} size={50} /></View> : null}
      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 22, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <Animated.View entering={FadeInDown.delay(200).duration(450)} style={{ marginLeft: -8, alignSelf: 'flex-start' }}><Brocco mood={mine ? 'chef' : 'joy'} size={140} label="" playful /></Animated.View>
        <Animated.View entering={FadeInDown.delay(300).duration(450)}>
          <AppText variant="display" accessibilityRole="header" style={{ fontSize: 50, lineHeight: 52, letterSpacing: -2.2, color: colors.white }}>{mine ? 'Quel\nchef\u00A0!' : 'Bon\nappétit\u00A0!'}</AppText>
          <AppText accessibilityLiveRegion="polite" style={{ color: colors.white, opacity: 0.86, fontSize: 16, lineHeight: 23, marginTop: 8 }}>
            {failed ? 'La photo n’a pas pu être gardée. Réessaie.' : mine ? 'Ta photo est dans ton carnet.' : total > 1 ? `Déjà ${total} plats cuisinés. Garde un souvenir de celui-ci.` : 'Ton premier plat avec Brocco. Garde un souvenir.'}
          </AppText>
        </Animated.View>
        <View style={{ gap: 6, marginTop: 24 }}>
          <Button variant="secondary" icon={mine ? Share2 : Camera} label={mine ? 'Partager mon plat' : 'Photographier mon plat'} onPress={mine ? () => setSharing(true) : () => void shoot()} />
          <PressableScale accessibilityLabel="Terminer" onPress={leave} style={{ height: 50, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="label" style={{ fontSize: 16, color: colors.white }}>Terminer</AppText>
          </PressableScale>
        </View>
      </View>
      <ShareSheet visible={sharing} onClose={() => setSharing(false)} title="Ton plat en affiche" poster={<DishPoster recipe={recipe} photo={mine} />} />
    </View>
  );
}
