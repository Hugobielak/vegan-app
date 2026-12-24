import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { RotateCcw, X } from 'lucide-react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutDown, interpolateColor, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, IconButton } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { FOODS, type FoodId } from '@/components/Food3D';
import { Flyer, type Flight, type Layer, type Point } from '@/components/melange/Flyer';
import { Pot } from '@/components/melange/Pot';
import { Results } from '@/components/melange/Results';
import { Shelf } from '@/components/melange/Shelf';
import { diveAt, MAX_FOODS, MIX, POT, ZOOM, type Clock, type Stage } from '@/components/melange/stage';
import { MotionContext } from '@/components/motion';
import { Scene, useSceneSize } from '@/components/Scene';
import { haptics } from '@/lib/haptics';
import { mixRecipes, possibilities, type Mix } from '@/lib/melange';
import { useCarnet, usePantry } from '@/lib/recipes';
import { colors, springs } from '@/theme/theme';

type Phase = 'choisir' | 'melanger' | 'recettes';
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Couleur moyenne des aliments choisis, pour la soupe. */
const blend = (foods: FoodId[]) => foods.reduce((mix, id, i) => interpolateColor(1 / (i + 1), [0, 1], [mix, FOODS[id].tint]) as string, colors.butter as string);

/** « Tomate, oignon et citron » */
const sentence = (foods: FoodId[]) => foods.map((id, i) => (i ? FOODS[id].label.toLowerCase() : FOODS[id].label)).join(', ').replace(/, ([^,]*)$/, ' et $1');

/** On réveille ce qu'on a au frigo, tout se met à tourner, on mélange, et les recettes sortent de la marmite. */
export default function Melange() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  const scene = useSceneSize();
  const carnet = useCarnet();
  const pantry = usePantry();

  const [flights, setFlights] = useState<Flight[]>([]);
  const [phase, setPhase] = useState<Phase>('choisir');
  const [mixes, setMixes] = useState<Mix[]>([]);
  /** Le couvercle est retombé : plus rien ne bouge, l'horloge s'arrête. */
  const [resting, setResting] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const chosen = flights.filter((f) => !f.leaving).map((f) => f.id);
  const { count, friends } = possibilities(carnet, chosen);
  const full = chosen.length >= MAX_FOODS;

  // --- Scène : tout part du dessus du socle, dans le décor ---
  const base = scene.at(0.5, 0.785);
  const potSize = Math.min(280, scene.width * 0.72);
  const potTop = base.y - potSize * POT.base;
  const mouth = potTop + potSize * POT.broth;
  const brocco = potSize * 0.53;
  const broccoTop = potTop + potSize * POT.rim + 6 - brocco * 1.2 * 0.72;
  const stage: Stage = { cx: base.x, cy: mouth - potSize * 0.17, rx: scene.width * 0.36, ry: potSize * 0.17, mouth, pot: potSize, potLeft: base.x - potSize / 2, potTop };

  // --- Horloge commune, sur le fil d'interface ---
  const scroll = useSharedValue(0);
  const phaseAngle = useSharedValue(0);
  const time = useSharedValue(0);
  const mix = useSharedValue(-1);
  const energy = useSharedValue(0);
  const beat = useSharedValue(0);
  const rev = useSharedValue(0);
  const bump = useSharedValue(0);
  const leave = useSharedValue(0);
  const closeUp = useSharedValue(0);
  const wave = { t: useSharedValue(0), at: useSharedValue(0), force: useSharedValue(0) };
  const clock: Clock = { phase: phaseAngle, time, mix, energy, beat };
  const clockwork = useFrameCallback((frame) => {
    const dt = Math.min(0.05, (frame.timeSincePreviousFrame ?? 16) / 1000);
    time.set(time.get() + dt);
    if (mix.get() >= 0) mix.set(mix.get() + dt);
    const rush = mix.get() >= 0 ? 2 + Math.min(1, mix.get() / MIX.swirl) * 9 : 0;
    phaseAngle.set(phaseAngle.get() + dt * (0.55 + energy.get() * 1.5 + rev.get() * 6 + rush));
  }, false);
  const running = focused && !resting && !still;
  useEffect(() => {
    clockwork.setActive(running);
  }, [clockwork, running]);
  useEffect(() => {
    energy.set(withSpring(chosen.length / MAX_FOODS, springs.soft));
  }, [chosen.length, energy]);

  const camera = useAnimatedStyle(() => ({ transformOrigin: 'top', transform: [{ scale: 1 + (ZOOM - 1) * closeUp.get() }] }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: scene.height * (ZOOM - 1) * closeUp.get() }] }));
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: -beat.get() * 9 }, { scaleY: 1 + beat.get() * 0.03 }] }));
  const exit = useAnimatedStyle(() => ({ opacity: 1 - leave.get(), transform: [{ translateY: leave.get() * 60 }, { scale: 1 - leave.get() * 0.12 }] }));

  function toggle(id: FoodId, from: Point, cell: number) {
    if (phase !== 'choisir') return;
    const flying = flights.find((f) => f.id === id);
    if (flying?.leaving) return;
    if (!flying && full) {
      haptics.warning();
      bump.set(withSequence(withTiming(1, { duration: 80 }), withSpring(0, springs.pop)));
      return;
    }
    if (flying) haptics.select();
    else haptics.tap();
    // Chaque toucher secoue tout le monde, et de plus en plus fort.
    beat.set(withSequence(withTiming(1, { duration: 110, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 7, stiffness: 150, mass: 0.7 })));
    if (!still) {
      wave.at.set(cell);
      wave.force.set(0.55 + (chosen.length / MAX_FOODS) * 0.9);
      wave.t.set(0);
      wave.t.set(withTiming(1, { duration: 900, easing: Easing.linear }));
    }
    setFlights(flying ? flights.map((f) => (f.id === id ? { ...f, from, leaving: true } : f)) : [...flights, { id, from, leaving: false }]);
  }

  const later = (seconds: number, run: () => void) => timers.current.push(setTimeout(run, seconds * 1000));

  function launch() {
    if (phase !== 'choisir' || !chosen.length) return;
    const found = mixRecipes(carnet, chosen, pantry);
    setMixes(found);
    if (still) {
      setPhase('recettes');
      leave.set(1);
      haptics.success();
      return;
    }
    setFlights(flights.filter((f) => !f.leaving));
    setPhase('melanger');
    mix.set(0);
    closeUp.set(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }));
    const hit = (force: number) => bump.set(withSequence(withTiming(force, { duration: 70 }), withSpring(0, springs.pop)));
    chosen.forEach((_, i) => later(diveAt(i, chosen.length) + MIX.dive * 0.92, () => {
      haptics.tap();
      hit(0.7);
    }));
    later(MIX.clang, () => {
      haptics.warning();
      hit(1.5);
    });
    [0.25, 0.42, 0.56, 0.68, 0.78].forEach((s) => later(MIX.clang + s, haptics.tap));
    later(MIX.pop, () => {
      haptics.success();
      hit(1.8);
      setPhase('recettes');
      closeUp.set(withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) }));
      leave.set(withDelay(220, withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) })));
    });
    later(MIX.pop + 1.2, () => setResting(true));
  }

  function restart() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    mix.set(-1);
    rev.set(0);
    setFlights([]);
    setResting(false);
    setMixes([]);
    setPhase('choisir');
    closeUp.set(0);
    leave.set(withSpring(0, springs.soft));
  }

  const land = (id: FoodId) => setFlights((all) => all.filter((f) => f.id !== id || !f.leaving));
  const crew = (layer: Layer) => flights.map((f) => (
    <Flyer key={f.id} {...f} index={Math.max(0, chosen.indexOf(f.id))} count={Math.max(1, chosen.length)} layer={layer} stage={stage} clock={clock} still={still} onGone={land} />
  ));

  const n = chosen.length;
  const [title, text] = phase === 'recettes'
    ? [mixes.length > 1 ? `${mixes.length} idées\npour toi` : 'Une idée\npour toi', '']
    : phase === 'melanger' ? ['Brocco\nmélange…', '']
      : !n ? ['Réveille\nton frigo', 'Touche ce que tu as.']
        : count ? [`${count} recette${count > 1 ? 's' : ''}\navec ça`, full ? 'La marmite est pleine.' : count > 1 ? 'Les réveillés vont bien avec.' : 'Tu peux mélanger.']
          : ['Mélange\ninédit', 'Brocco cherchera au plus proche.'];
  const panelTop = scene.height - 34;
  const dock = Math.max(insets.bottom, 14) + 8;
  const live = phase !== 'recettes';

  return (
    <MotionContext.Provider value={focused}>
      {focused ? <StatusBar style="dark" /> : null}
      <View style={{ flex: 1, backgroundColor: colors.bg, overflow: 'hidden' }}>
        <Animated.View style={camera}><Scene name="melange" scroll={scroll} /></Animated.View>

        {/* Le frigo */}
        <Animated.View style={[{ position: 'absolute', top: panelTop, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden' }, panel]}>
          {phase === 'choisir' ? (
            <Animated.View entering={FadeInDown.duration(420)} exiting={FadeOutDown.duration(320)} style={{ flex: 1 }}>
              <Shelf chosen={chosen} friends={friends} full={full} wave={wave} bottom={dock + (n ? 84 : 10)} onToggle={toggle} />
            </Animated.View>
          ) : null}
          {phase === 'melanger' ? (
            <Animated.View entering={FadeIn.delay(420).duration(380)} exiting={FadeOut.duration(120)} style={{ paddingHorizontal: 30, paddingTop: 34 }}>
              <AppText variant="h2" numberOfLines={3} style={{ fontSize: 24, lineHeight: 31, letterSpacing: -0.6, textAlign: 'center' }}>{sentence(chosen)}</AppText>
            </Animated.View>
          ) : null}
        </Animated.View>

        {/* La scène, du fond vers l'avant */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, camera]}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, exit]}>
            {crew('back')}
            <Animated.View style={[{ position: 'absolute', left: base.x - brocco / 2, top: broccoTop, transformOrigin: 'bottom' }, hop]}>
              <Brocco mood="chef" size={brocco} label="" />
            </Animated.View>
            <Pot stage={stage} clock={clock} bump={bump} broth={blend(chosen)}>{phase === 'choisir' ? null : crew('inside')}</Pot>
            {crew('front')}
          </Animated.View>
        </Animated.View>

        {phase === 'recettes' ? (
          <>
            <Results mixes={mixes} stage={stage} top={insets.top + 118} bottom={dock} still={still} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: stage.mouth - 60, height: 120 }}><Confetti /></View>
          </>
        ) : null}

        <Animated.View key={title} entering={FadeInUp.duration(260)} exiting={FadeOut.duration(90)} pointerEvents="none" style={{ position: 'absolute', top: insets.top + 12, left: 22, right: live ? 90 : 130 }}>
          <AppText variant="display" accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={2} maxFontSizeMultiplier={1.1} style={{ fontSize: 38, lineHeight: 40 }}>{title}</AppText>
          {text ? <AppText variant="label" maxFontSizeMultiplier={1.1} style={{ marginTop: 6, lineHeight: 19, maxWidth: 230, opacity: 0.74 }}>{text}</AppText> : null}
        </Animated.View>
        <View style={{ position: 'absolute', top: insets.top + 12, right: 18, flexDirection: 'row', gap: 10 }}>
          {phase === 'recettes' || (phase === 'choisir' && n > 1) ? <Animated.View entering={FadeIn} exiting={FadeOut.duration(100)}><IconButton icon={RotateCcw} label="Recommencer" onPress={restart} /></Animated.View> : null}
          <IconButton icon={X} label="Fermer" onPress={close} />
        </View>

        {phase === 'choisir' && n ? (
          <Animated.View entering={FadeInDown.duration(300)} exiting={FadeOutDown.duration(200)} style={{ position: 'absolute', left: 20, right: 20, bottom: dock }}>
            {/* Rester appuyé fait tourner de plus en plus vite. */}
            <Button label={`Mélanger ${n > 1 ? `ces ${n} aliments` : FOODS[chosen[0]].label.toLowerCase()}`} haptic={false} onPress={launch}
              onPressIn={() => {
                haptics.select();
                rev.set(withTiming(1, { duration: 1100, easing: Easing.in(Easing.quad) }));
              }}
              onPressOut={() => rev.set(withTiming(0, { duration: 500 }))} />
          </Animated.View>
        ) : null}
      </View>
    </MotionContext.Provider>
  );
}
