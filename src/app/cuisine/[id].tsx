import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Camera, Pause, Play, Plus, RotateCcw, Share2, Timer as TimerIcon, X } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText, Button, IconButton, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { PhotoShade } from '@/components/PhotoShade';
import { Marmite, MARMITE_MOUTH, MARMITE_RATIO } from '@/components/recettes/Marmite';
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
import { colors, fonts, lift, radius } from '@/theme/theme';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

export default function CuisinePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const carnet = useCarnet();
  const cooking = useCooking();
  const [finished, setFinished] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const recipe = findRecipe(carnet, id);
  if (!recipe) return <Redirect href="/carnet" />;
  if (finished) return <Fini revealed={revealed} recipe={recipe} total={carnet.cooked.length} shot={carnet.cooked.find((k) => k.id === recipe.id)?.photo ?? null} saved={carnet.saved.includes(recipe.id)} />;
  if (cooking?.recipeId !== id || !recipe.steps.length) return <Redirect href={{ pathname: '/recette/[id]', params: { id } }} />;
  return (
    <Cuisine recipe={recipe} servings={cooking.servings} step={Math.min(cooking.step, recipe.steps.length - 1)} timers={cooking.timers}
      onFinish={(byMix) => {
        setRevealed(byMix);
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

function Cuisine({ recipe, servings, step, timers, onFinish }: { recipe: Recipe; servings: number; step: number; timers: Timer[]; onFinish: (byMix: boolean) => void }) {
  useKeepAwake();
  const reduced = useReducedMotion();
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
  const spin = useSharedValue(0);
  const mix = useSharedValue(0);
  const potWidth = Math.min(width - 32, height * (height < 720 ? 0.37 : 0.41), 400);
  /** Trajet de la marmite jusqu'au centre de l'écran, mesuré au début du final. */
  const travel = useSharedValue(0);
  const potRef = useRef<ComponentRef<typeof View>>(null);
  const [mixing, setMixing] = useState(false);
  const finale = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => finale.current.forEach(clearTimeout), []);
  const centre = height * 0.52;
  const grow = Math.min(1.3, (width - 8) / potWidth) - 1;

  // Chaque nouvelle étape donne un tour de cuillère à ce qui est déjà dans la marmite.
  useEffect(() => {
    if (step) spin.set(withTiming(2.4, { duration: 260 }));
  }, [spin, step]);
  // Remuer au doigt ne doit pas lancer ni arrêter le minuteur : on ignore le toucher qui suit.
  const stirredAt = useRef(0);
  const markStir = () => {
    stirredAt.current = Date.now();
  };
  const stir = usePanGesture({
    activeOffsetX: [-8, 8],
    onActivate: () => {
      'worklet';
      scheduleOnRN(markStir);
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(markStir);
    },
    onUpdate: (e) => {
      'worklet';
      spin.set(Math.max(-6, Math.min(6, -e.velocityX / 110)));
    },
  });

  /** Le grand final : tout tourne, se mélange, et le plat sort du tourbillon. */
  function finish() {
    if (mixing) return;
    if (reduced) return onFinish(false);
    potRef.current?.measureInWindow((_x, y) => {
      travel.set(centre - (y + potWidth * MARMITE_MOUTH));
      setMixing(true);
      mix.set(withTiming(1, { duration: MIX_MS, easing: Easing.linear }));
      finale.current = [
        ...[0, 420, 780, 1080, 1330, 1540, 1720, 1880, 2020, 2140].map((t) => setTimeout(haptics.select, t)),
        setTimeout(() => onFinish(true), MIX_MS + 60),
      ];
    });
  }
  const calm = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, mix.get() * 7) }));
  const rise = useAnimatedStyle(() => {
    const k = Math.min(1, mix.get() / 0.3);
    const e = k * k * (3 - 2 * k);
    return { transformOrigin: [potWidth / 2, potWidth * MARMITE_MOUTH, 0], transform: [{ translateY: travel.get() * e }, { scale: 1 + grow * (e * 0.75 + mix.get() * 0.25) }] };
  });
  const touchPot = () => {
    if (Date.now() - stirredAt.current < 350) return;
    spin.set(withTiming(3.2, { duration: 160 }));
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
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 10 }}>
      <Animated.View style={[{ paddingHorizontal: 20, paddingBottom: 10, gap: 14 }, calm]}>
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
      </Animated.View>

      <Animated.View style={[{ flex: 1 }, calm]}>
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
      </Animated.View>

      <View ref={potRef} style={{ alignSelf: 'center', zIndex: 1 }}>
      <GestureDetector gesture={stir}>
        <Animated.View style={rise}>
          <PotTimer label={seconds ? null : 'Remuer la marmite'} seconds={mixing ? null : seconds} timer={mixing ? undefined : here} now={now} step={step} width={potWidth} onPress={touchPot}>
            <Marmite width={potWidth} foods={foods} filled={poured.length > 0 || step > 0} stirring={last} finale={mixing} simmering={!!here && here.endsAt !== null} spin={spin} mix={mix} />
          </PotTimer>
        </Animated.View>
      </GestureDetector>
      </View>

      {others.length ? (
        <Animated.View style={[{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 10 }, calm]}>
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
        </Animated.View>
      ) : null}

      <Animated.View style={[{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 12) + 8 }, calm]}>
        <Button variant="secondary" label="" icon={ArrowLeft} accessibilityLabel="Étape précédente" disabled={step === 0} onPress={() => go(step - 1)} style={{ width: 64, height: 64, paddingHorizontal: 0, gap: 0 }} />
        <Button label={last ? 'C’est prêt\u00A0!' : 'Étape suivante'} onPress={() => (last ? finish() : go(step + 1))} style={{ flex: 1, height: 64 }} />
      </Animated.View>

      {mixing ? <Reveal recipe={recipe} mix={mix} centre={centre} onSkip={() => onFinish(false)} /> : null}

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
    </GestureHandlerRootView>
  );
}

/** Durée du grand final. */
const MIX_MS = 3000;

/** Le plat sort du tourbillon et prend tout l'écran. Toucher l'écran passe directement à la fin. */
function Reveal({ recipe, mix, centre, onSkip }: { recipe: Recipe; mix: SharedValue<number>; centre: number; onSkip: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const full = Math.hypot(width / 2, Math.max(centre, height - centre)) * 2 + 8;
  const title = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, mix.get() * 6 - 0.8)) * (1 - Math.min(1, Math.max(0, (mix.get() - 0.7) * 10))) }));
  const size = useDerivedValue(() => {
    const k = Math.min(1, Math.max(0, (mix.get() - 0.72) / 0.28));
    return full * k * k * (3 - 2 * k);
  });
  // Un disque qui s'ouvre sur la photo, elle-même immobile : aucun saut avec l'écran de fin.
  const disc = useAnimatedStyle(() => ({ width: size.get(), height: size.get(), borderRadius: size.get() / 2, left: width / 2 - size.get() / 2, top: centre - size.get() / 2 }));
  // Le bord de l'assiette, qui disparaît quand la photo remplit l'écran.
  const plate = useAnimatedStyle(() => {
    const d = size.get() * 1.09;
    return { opacity: size.get() > 0 ? 1 : 0, width: d, height: d, borderRadius: d / 2, left: width / 2 - d / 2, top: centre - d / 2 };
  });
  const photo = useAnimatedStyle(() => ({ left: size.get() / 2 - width / 2, top: size.get() / 2 - centre }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Passer l’animation" onPress={onSkip} style={[StyleSheet.absoluteFill, { zIndex: 2 }]}>
      <Animated.View style={[{ position: 'absolute', left: 22, right: 22, top: insets.top + 28 }, title]}>
        <AppText variant="display" accessibilityLiveRegion="polite" style={{ fontSize: 46, lineHeight: 48, letterSpacing: -2 }}>{'On mélange\u00A0tout\u00A0!'}</AppText>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', backgroundColor: colors.white }, lift, plate]} />
      <Animated.View style={[{ position: 'absolute', overflow: 'hidden' }, disc]}>
        <Animated.View style={[{ position: 'absolute', width, height }, photo]}><RecipePhoto instant recipe={recipe} iconSize={width * 0.7} style={{ flex: 1 }} /></Animated.View>
      </Animated.View>
    </Pressable>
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
  const height = width * MARMITE_RATIO;
  return (
    <View style={{ alignItems: 'center' }}>
      <PressableScale accessibilityLabel={label ?? `${action}, ${clock(left)}`} onPress={onPress} haptic={!!seconds} scaleTo={0.98} style={{ width, height }}>
        {children}
        {seconds ? (
          <Animated.View key={step} entering={FadeIn.delay(200).duration(300)} pointerEvents="none"
            style={{ position: 'absolute', zIndex: 1, left: 0, right: 0, top: height * 0.55, height: height * 0.32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon size={width * 0.062} color={colors.ink} fill={colors.ink} />
            <AppText maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: width * (left >= 3600 ? 0.115 : 0.145), lineHeight: width * 0.17, letterSpacing: -1.6, fontVariant: ['tabular-nums'] }}>{clock(left)}</AppText>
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
function Fini({ recipe, total, saved, shot, revealed }: { revealed: boolean; recipe: Recipe; total: number; saved: boolean; shot: string | null }) {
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
      <Animated.View key={mine ? 'moi' : 'recette'} entering={revealed && !mine ? undefined : FadeIn.duration(600)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        {mine ? <Image source={mine} style={{ flex: 1 }} contentFit="cover" accessibilityLabel="Ton plat" /> : <RecipePhoto instant recipe={recipe} iconSize={width * 0.7} style={{ flex: 1 }} />}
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
