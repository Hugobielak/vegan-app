import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { ArrowLeft, ArrowRight, Check, Pause, Play, Plus, RotateCcw, Timer as TimerIcon, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { AppText, Button, Card, IconButton, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { HeartButton } from '@/components/recettes/HeartButton';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { addMinute, clearTimer, clock, goToStep, markRung, pauseTimer, resumeTimer, secondsLeft, startTimer, stopCooking, useCooking, useNow, type Timer } from '@/lib/cooking';
import { haptics } from '@/lib/haptics';
import { formatAmount, scale } from '@/lib/quantities';
import { findRecipe, ingredientsOfStep, markCooked, useCarnet, type Recipe, type Step } from '@/lib/recipes';
import { colors, fonts, radius, shadow, springs } from '@/theme/theme';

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
    fill.set(withSpring(state === 'apres' ? 0 : 1, springs.soft));
  }, [fill, state]);
  const style = useAnimatedStyle(() => ({ width: `${Math.min(100, Math.max(0, fill.get() * 100))}%` }));
  return (
    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' }}>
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
  const others = timers.filter((t) => t.step !== step);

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
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton icon={X} label="Quitter, je reprendrai plus tard" onPress={leave} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption">Étape {step + 1} sur {recipe.steps.length}</AppText>
            <AppText variant="label" numberOfLines={1} style={{ fontSize: 15.5 }}>{recipe.title}</AppText>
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
              <Animated.View key={t.step} entering={FadeInDown.springify().damping(15)} exiting={FadeOut.duration(120)} layout={LinearTransition}>
                <PressableScale accessibilityLabel={`Minuteur de l’étape ${t.step + 1}, ${left ? `reste ${clock(left)}` : 'terminé'}`} onPress={() => go(t.step)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: left ? colors.matcha : colors.rose }}>
                  <TimerIcon size={16} color={left ? colors.green : colors.roseInk} strokeWidth={2.6} />
                  <AppText variant="label" style={{ color: left ? colors.green : colors.roseInk, fontVariant: ['tabular-nums'] }}>Étape {t.step + 1} · {left ? clock(left) : 'c’est prêt'}</AppText>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <Button variant="secondary" label="" icon={ArrowLeft} accessibilityLabel="Étape précédente" disabled={step === 0} onPress={() => go(step - 1)} style={{ width: 64, height: 64, paddingHorizontal: 0, gap: 0 }} />
        <Button label={last ? 'C’est prêt\u00A0!' : 'Étape suivante'} icon={last ? Check : ArrowRight} onPress={() => (last ? onFinish() : go(step + 1))} style={{ flex: 1, height: 64 }} />
      </View>
    </View>
  );
}

function Page({ recipe, step, index, active, factor, timer, now }: { recipe: Recipe; step: Step; index: number; active: boolean; factor: number; timer: Timer | undefined; now: number }) {
  const used = ingredientsOfStep(recipe, step.text);
  // Lisible de loin quand c'est court, sans repousser le minuteur hors de l'écran quand c'est long.
  const size = step.text.length > 190 ? 19 : step.text.length > 110 ? 22 : 26;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 26, gap: 22 }}>
      <AppText style={{ fontFamily: fonts.heavy, fontSize: size, lineHeight: Math.round(size * 1.38), letterSpacing: -0.4 }}>{step.text}</AppText>
      {used.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {used.map((i, k) => {
            const amount = formatAmount(scale(i, factor));
            return (
              <View key={k} style={[{ flexDirection: 'row', gap: 6, maxWidth: '100%', borderRadius: 20, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 9 }, shadow]}>
                <AppText variant="label" style={{ flexShrink: 1 }}>{i.name}</AppText>
                {amount ? <AppText variant="label" style={{ color: colors.green }}>{amount}</AppText> : null}
              </View>
            );
          })}
        </View>
      ) : null}
      {step.seconds ? <TimerCard step={index} seconds={step.seconds} timer={timer} now={now} /> : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: 150 }}>
          {active ? <Animated.View entering={FadeIn.duration(300)}><Brocco mood="chef" size={132} label="" playful /></Animated.View> : null}
        </View>
      )}
    </ScrollView>
  );
}

const RING = 168;
const R = RING / 2 - 9;
const LENGTH = 2 * Math.PI * R;

function TimerCard({ step, seconds, timer, now }: { step: number; seconds: number; timer: Timer | undefined; now: number }) {
  const reduced = useReducedMotion();
  const left = timer ? secondsLeft(timer, now) : seconds;
  const done = !!timer && left === 0;
  const running = !!timer && timer.endsAt !== null && !done;
  const shake = useSharedValue(0);
  useEffect(() => {
    if (done && !reduced) shake.set(withSequence(withTiming(-5, { duration: 60 }), withRepeat(withTiming(5, { duration: 90 }), 7, true), withSpring(0, springs.pop)));
  }, [done, reduced, shake]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.get()}deg` }] }));
  const ratio = timer ? left / timer.total : 1;

  return (
    <Card tone={done ? 'rose' : 'matcha'} style={{ borderRadius: radius.xl, alignItems: 'center', gap: 16, paddingVertical: 22 }}>
      <Animated.View accessible accessibilityRole="timer" accessibilityLabel={done ? 'Minuteur terminé' : `Minuteur, ${clock(left)}`} style={[{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.veil} strokeWidth={12} fill="none" />
          {done ? null : <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.green} strokeWidth={12} strokeLinecap="round" fill="none" strokeDasharray={`${LENGTH} ${LENGTH}`} strokeDashoffset={LENGTH * (1 - ratio)} />}
        </Svg>
        {done ? <Animated.View entering={ZoomIn.springify().damping(11)}><Brocco mood="joy" size={92} label="" /></Animated.View> : (
          <AppText style={{ fontFamily: fonts.black, fontSize: left >= 3600 ? 31 : 38, lineHeight: 48, letterSpacing: -1, color: colors.green, fontVariant: ['tabular-nums'] }}>{clock(left)}</AppText>
        )}
      </Animated.View>
      {done ? <AppText variant="h2" accessibilityLiveRegion="assertive" style={{ color: colors.roseInk }}>{'C’est prêt\u00A0!'}</AppText> : null}
      {!timer ? <Button label="Lancer le minuteur" icon={Play} onPress={() => startTimer(step, seconds)} style={{ alignSelf: 'stretch' }} /> : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button variant="secondary" label="1 min" icon={Plus} accessibilityLabel="Ajouter une minute" onPress={() => addMinute(step)} />
          {done ? <Button label="OK" icon={Check} onPress={() => clearTimer(step)} /> : (
            <>
              <IconBox icon={running ? Pause : Play} label={running ? 'Mettre en pause' : 'Reprendre le minuteur'} onPress={() => (running ? pauseTimer(step) : resumeTimer(step))} dark />
              <IconBox icon={RotateCcw} label="Remettre à zéro" onPress={() => clearTimer(step)} />
            </>
          )}
        </View>
      )}
    </Card>
  );
}

function IconBox({ icon, label, onPress, dark }: { icon: typeof Play; label: string; onPress: () => void; dark?: boolean }) {
  return <Button variant={dark ? 'primary' : 'secondary'} label="" icon={icon} accessibilityLabel={label} onPress={onPress} style={{ width: 58, paddingHorizontal: 0, gap: 0 }} />;
}

function Fini({ recipe, total, saved }: { recipe: Recipe; total: number; saved: boolean }) {
  const insets = useSafeAreaInsets();
  useEffect(() => haptics.success(), []);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ flex: 1, backgroundColor: colors.matcha, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, paddingTop: insets.top + 24, paddingBottom: 34, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden' }}>
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <RecipePhoto recipe={recipe} iconSize={80} style={{ width: 220, height: 220, borderRadius: 110, borderWidth: 7, borderColor: colors.white }} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(220).springify().damping(12)} style={{ marginTop: -62 }}><Brocco mood="joy" size={118} label="" playful /></Animated.View>
        <Animated.View entering={FadeInDown.delay(320).springify().damping(14)}>
          <AppText variant="title" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42, color: colors.green, textAlign: 'center' }}>{'Bon appétit\u00A0!'}</AppText>
        </Animated.View>
        <AppText variant="label" style={{ color: colors.green, textAlign: 'center', paddingHorizontal: 30, fontSize: 15 }}>
          {total > 1 ? `Déjà ${total} recettes cuisinées avec Brocco.` : 'Ta première recette cuisinée avec Brocco.'}
        </AppText>
        <Confetti delay={260} />
      </View>
      <View style={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 12 }}>
        {recipe.source === 'catalogue' ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <AppText variant="label" style={{ fontSize: 16 }}>{saved ? 'Gardée dans ton carnet' : 'Tu la referas\u00A0?'}</AppText>
              <AppText variant="caption">{saved ? 'Tu la retrouves dans « Gardées ».' : 'Touche le cœur pour la garder.'}</AppText>
            </View>
            <HeartButton id={recipe.id} title={recipe.title} saved={saved} size={52} />
          </Card>
        ) : null}
        <Button label="Terminer" onPress={leave} />
      </View>
    </ScrollView>
  );
}
