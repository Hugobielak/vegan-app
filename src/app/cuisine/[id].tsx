import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Pause, Play, Plus, RotateCcw, Timer as TimerIcon, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText, Button, IconButton, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { PhotoShade } from '@/components/PhotoShade';
import { HeartButton } from '@/components/recettes/HeartButton';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { addMinute, clearTimer, clock, goToStep, markRung, pauseTimer, resumeTimer, secondsLeft, startTimer, stopCooking, useCooking, useNow, type Timer } from '@/lib/cooking';
import { haptics } from '@/lib/haptics';
import { formatAmount, scale } from '@/lib/quantities';
import { findRecipe, ingredientsOfStep, markCooked, useCarnet, type Recipe, type Step } from '@/lib/recipes';
import { colors, fonts, radius } from '@/theme/theme';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

export default function CuisinePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const carnet = useCarnet();
  const cooking = useCooking();
  const [finished, setFinished] = useState(false);
  const recipe = findRecipe(carnet, id);
  if (!recipe) return <Redirect href="/carnet" />;
  if (finished) return <Fini recipe={recipe} total={carnet.cooked.length} saved={carnet.saved.includes(recipe.id)} />;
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
  const { width } = useWindowDimensions();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const now = useNow(timers.some((t) => t.endsAt !== null && !t.rung));
  const last = step === recipe.steps.length - 1;
  const ended = timers.find((t) => t.endsAt !== null && secondsLeft(t, now) === 0);
  const others = timers.filter((t) => t.step !== step && t !== ended);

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
            <Page recipe={recipe} step={s} index={i} active={i === step} factor={servings / recipe.servings} timer={timers.find((t) => t.step === i)} now={now} />
          </View>
        ))}
      </ScrollView>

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

function Page({ recipe, step, index, active, factor, timer, now }: { recipe: Recipe; step: Step; index: number; active: boolean; factor: number; timer: Timer | undefined; now: number }) {
  const small = useWindowDimensions().height < 720;
  const used = ingredientsOfStep(recipe, step.text);
  // Lisible de loin quand c'est court, sans repousser le minuteur hors de l'écran quand c'est long.
  const size = step.text.length > 190 ? 20 : step.text.length > 110 ? 24 : 29;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 20, gap: 24 }}>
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
      {step.seconds ? <TimerRing step={index} seconds={step.seconds} timer={timer} now={now} /> : (
        <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', minHeight: small ? 112 : 170 }}>
          {active ? <Animated.View entering={FadeIn.duration(400)}><Brocco mood="chef" size={small ? 104 : 150} label="" playful /></Animated.View> : null}
        </View>
      )}
    </ScrollView>
  );
}

const RING = 208;
const R = RING / 2 - 7;
const LENGTH = 2 * Math.PI * R;

/** Le minuteur, seul au milieu de l'écran : on touche le cadran pour lancer ou mettre en pause. */
function TimerRing({ step, seconds, timer, now }: { step: number; seconds: number; timer: Timer | undefined; now: number }) {
  const left = timer ? secondsLeft(timer, now) : seconds;
  const running = !!timer && timer.endsAt !== null;
  const ratio = timer ? left / timer.total : 1;
  const toggle = () => (!timer ? startTimer(step, seconds) : running ? pauseTimer(step) : resumeTimer(step));
  const action = !timer ? 'Lancer le minuteur' : running ? 'Mettre en pause' : 'Reprendre le minuteur';
  const Icon = running ? Pause : Play;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <PressableScale accessibilityLabel={`${action}, ${clock(left)}`} onPress={toggle} scaleTo={0.97} style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.line} strokeWidth={10} fill={colors.surface} />
          <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.green} strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray={`${LENGTH} ${LENGTH}`} strokeDashoffset={LENGTH * (1 - ratio)} />
        </Svg>
        <AppText style={{ fontFamily: fonts.black, fontSize: left >= 3600 ? 38 : 50, lineHeight: 58, letterSpacing: -1.8, fontVariant: ['tabular-nums'] }}>{clock(left)}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon size={14} color={colors.green} fill={colors.green} />
          <AppText variant="label" style={{ color: colors.green }}>{!timer ? 'Lancer' : running ? 'Pause' : 'Reprendre'}</AppText>
        </View>
      </PressableScale>
      <View style={{ flexDirection: 'row', gap: 26, height: 40, alignItems: 'center' }}>
        {timer ? (
          <>
            <TextAction icon={Plus} label="1 min" hint="Ajouter une minute" onPress={() => addMinute(step)} />
            <TextAction icon={RotateCcw} label="Remettre à zéro" hint="Remettre à zéro" onPress={() => clearTimer(step)} />
          </>
        ) : null}
      </View>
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

/** Fin de recette : la photo du plat prend tout l'écran. */
function Fini({ recipe, total, saved }: { recipe: Recipe; total: number; saved: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useEffect(() => haptics.success(), []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.photoShade }}>
      <StatusBar style="light" />
      <Animated.View entering={FadeIn.duration(450)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <RecipePhoto recipe={recipe} iconSize={width * 0.7} style={{ flex: 1 }} />
        <PhotoShade from={0.2} />
      </Animated.View>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '60%' }}><Confetti delay={260} /></View>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 22, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <Animated.View entering={FadeInDown.delay(200).duration(450)} style={{ marginLeft: -8 }}><Brocco mood="joy" size={140} label="" playful /></Animated.View>
        <Animated.View entering={FadeInDown.delay(300).duration(450)}>
          <AppText variant="display" accessibilityRole="header" style={{ fontSize: 50, lineHeight: 52, letterSpacing: -2.2, color: colors.white }}>{'Bon\nappétit\u00A0!'}</AppText>
          <AppText style={{ color: colors.white, opacity: 0.86, fontSize: 16, lineHeight: 23, marginTop: 8 }}>{total > 1 ? `Déjà ${total} recettes cuisinées avec Brocco.` : 'Ta première recette cuisinée avec Brocco.'}</AppText>
        </Animated.View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 26 }}>
          <Button variant="secondary" label="Terminer" onPress={leave} style={{ flex: 1 }} />
          {recipe.source === 'catalogue' ? <HeartButton id={recipe.id} title={recipe.title} saved={saved} size={58} /> : null}
        </View>
      </View>
    </View>
  );
}
