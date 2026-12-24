import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { RotateCcw, X } from 'lucide-react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown, interpolateColor, makeMutable, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Headline, IconButton } from '@/components/ui';
import { FOODS, PALE, SAUCE, type FoodId } from '@/components/Food3D';
import { Bowl, Chunks } from '@/components/melange/Bowl';
import { CookBody, CookHand, CookSpoon, type CookMotion } from '@/components/melange/Cook';
import { Floater, Flyer, FLIGHT_MS, Splash, tintOf, type Flight, type Point } from '@/components/melange/Flyer';
import { DECOR } from '@/components/melange/layers';
import { Results } from '@/components/melange/Results';
import { Shelf } from '@/components/melange/Shelf';
import { STIR } from '@/components/melange/stirFrames';
import { makeStage, MAX_FOODS, MIX, ramp, sinkAt, TITLE, type Clock } from '@/components/melange/stage';
import { MotionContext } from '@/components/motion';
import { haptics } from '@/lib/haptics';
import { mixRecipes, possibilities, type Mix } from '@/lib/melange';
import { takeFreeMix, usePremium } from '@/lib/premium';
import { useCarnet, usePantry } from '@/lib/recipes';
import { useTilt } from '@/lib/tilt';
import { colors, fonts } from '@/theme/theme';

type Phase = 'choisir' | 'melanger' | 'recettes';
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Images par seconde de Brocco, comme dans sa vidéo, et secondes entre deux clignements. */
const COOK_FPS = 24;
const BLINK_EVERY = 3.6;
const soft = Easing.inOut(Easing.cubic);

/** Couleur moyenne des aliments choisis, tirée vers le doré. */
const blendOf = (all: FoodId[]) => {
  const foods = all.filter((id) => !PALE.includes(id));
  const mean = foods.reduce((mix, id, i) => interpolateColor(1 / (i + 1), [0, 1], [mix, FOODS[id].tint]) as string, colors.butter as string);
  return foods.length > 1 ? (interpolateColor(0.55, [0, 1], [mean, SAUCE]) as string) : mean;
};

/** On choisit ce qu'on a au frigo, chaque aliment plonge dans la marmite, on mélange, et la recette sort du tourbillon. */
export default function Melange() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const carnet = useCarnet();
  const pantry = usePantry();
  const { premium } = usePremium();

  const [flights, setFlights] = useState<Flight[]>([]);
  const [phase, setPhase] = useState<Phase>('choisir');
  const [mixes, setMixes] = useState<Mix[]>([]);
  /** La recette est posée : l'horloge s'arrête. */
  const [resting, setResting] = useState(false);
  const [ready, setReady] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const chosen = flights.filter((f) => !f.leaving).map((f) => f.id);
  const { count, friends } = possibilities(carnet, chosen);
  const full = chosen.length >= MAX_FOODS;
  const n = chosen.length;

  const stage = makeStage(width, height, insets.top);

  // --- Horloge commune, sur le fil d'interface ---
  const angle = useSharedValue(0);
  const drift = useSharedValue(0);
  const time = useSharedValue(0);
  const mix = useSharedValue(-1);
  const whirl = useSharedValue(0);
  const push = useSharedValue(0);
  const rev = useSharedValue(0);
  const closeUp = useSharedValue(0);
  const leave = useSharedValue(0);
  const beat = useSharedValue<number>(STIR.rest);
  const breath = useSharedValue(0);
  const hop = useSharedValue(0);
  const cook: CookMotion = { beat, hop, breath, leave };
  const tilt = useTilt();
  const clock: Clock = { phase: angle, time, mix, whirl };
  const clockwork = useFrameCallback((frame) => {
    const dt = Math.min(0.05, (frame.timeSincePreviousFrame ?? 16) / 1000);
    time.set(time.get() + dt);
    let speed = 0.32 + push.get() * 0.9 + rev.get() * 2.4;
    if (mix.get() >= 0) {
      const m = mix.get() + dt;
      mix.set(m);
      const power = ramp(m, 0.1, 1.1) * (1 - ramp(m, MIX.calm, MIX.end) * 0.85);
      whirl.set(ramp(m, 0.35, 1.25) * (1 - ramp(m, MIX.birth, MIX.end)));
      speed += power * 5.2;
      // Il remue dès l'appui, et la vidéo dure juste le temps du mélange.
      beat.set(beat.get() + dt * COOK_FPS * 1.1);
      breath.set(breath.get() * 0.9);
    }
    if (mix.get() < 0) {
      // Au repos : il respire, et cligne des yeux de temps en temps (les images vont et viennent).
      const at = (time.get() % BLINK_EVERY) * COOK_FPS;
      beat.set(Math.min(STIR.rest, Math.abs(at - STIR.rest)));
      breath.set(Math.sin(time.get() * 1.9) * 0.14);
    }
    angle.set(angle.get() + dt * speed);
    // Les aliments suivent le courant, un peu en retard sur lui.
    drift.set(drift.get() + dt * (mix.get() >= 0 ? speed * 0.8 : speed * 0.4));
  }, false);
  const running = focused && !resting && !still;
  useEffect(() => {
    clockwork.setActive(running);
  }, [clockwork, running]);

  const { zoom } = stage;
  /** La caméra descend un peu : pendant le mélange, la marmite est au milieu de l'écran. */
  const down = height * 0.085;
  const room = stage.height;
  const camera = useAnimatedStyle(() => ({ transformOrigin: 'top', transform: [{ translateY: down * closeUp.get() }, { scale: 1 + (zoom - 1) * closeUp.get() }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: tilt.get() * 4 }] }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: closeUp.get() * (height - stage.panel + 20) }] }));
  const action = useAnimatedStyle(() => ({ opacity: 1 - closeUp.get(), transform: [{ translateY: closeUp.get() * 260 }] }));

  const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));

  function toggle(id: FoodId, from: Point) {
    if (phase !== 'choisir') return;
    const flying = flights.find((f) => f.id === id);
    if (flying?.leaving) return;
    if (!flying && full) {
      haptics.warning();
      return;
    }
    haptics.select();
    if (!flying && !still) {
      later(FLIGHT_MS, haptics.tap);
      push.set(withDelay(FLIGHT_MS, withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 1400, easing: Easing.out(Easing.quad) }))));
      // Brocco se tasse pendant le vol, se dresse au plongeon, puis se repose.
      hop.set(withSequence(withTiming(-0.7, { duration: FLIGHT_MS, easing: soft }), withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 520, easing: soft })));
    }
    setFlights(flying ? flights.map((f) => (f.id === id ? { ...f, from, leaving: true } : f)) : [...flights, { id, from, leaving: false, fly: makeMutable(still ? 1 : 0) }]);
  }

  function launch() {
    if (phase !== 'choisir' || !n) return;
    if (!premium && !takeFreeMix()) return router.push('/premium');
    setMixes(mixRecipes(carnet, chosen, pantry));
    if (still) {
      setPhase('recettes');
      leave.set(1);
      haptics.success();
      return;
    }
    setFlights(flights.filter((f) => !f.leaving));
    setPhase('melanger');
    mix.set(0);
    closeUp.set(withTiming(1, { duration: 1100, easing: soft }));
    chosen.forEach((_, i) => later((sinkAt(i, n) + 0.3) * 1000, haptics.tap));
    later(1200, () => setReady(true));
    later(MIX.birth * 1000, () => {
      haptics.success();
      setPhase('recettes');
      hop.set(withSequence(withTiming(1.2, { duration: 220, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 500, easing: soft })));
      leave.set(withDelay(140, withTiming(1, { duration: 300, easing: Easing.in(Easing.quad) })));
      closeUp.set(withTiming(0, { duration: 900, easing: soft }));
    });
    later((MIX.end + 0.2) * 1000, () => setResting(true));
  }

  function restart() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    mix.set(-1);
    whirl.set(0);
    rev.set(0);
    hop.set(0);
    closeUp.set(0);
    setFlights([]);
    setMixes([]);
    setResting(false);
    setReady(false);
    setPhase('choisir');
    leave.set(withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }

  const land = (id: FoodId) => setFlights((all) => all.filter((f) => f.id !== id || !f.leaving));
  const seatOf = (id: FoodId) => ({ index: Math.max(0, chosen.indexOf(id)), count: Math.max(1, n) });
  const blend = blendOf(chosen);

  const title = phase === 'recettes'
    ? { lead: 'Pour toi,', strong: mixes.length > 1 ? `${mixes.length}` : '1', tail: mixes.length > 1 ? 'idées' : 'idée' }
    : phase === 'melanger' ? { lead: 'Brocco', strong: 'mélange…' }
      : !n ? { lead: 'Ouvre ton', strong: 'frigo' }
        : count ? { lead: 'Avec ça,', strong: `${count}`, tail: count > 1 ? 'recettes' : 'recette' }
          : { lead: 'Mélange', strong: 'inédit' };
  const text = phase !== 'choisir' ? ''
    : !n ? 'Touche ce\nque tu as.'
      : !count ? 'Brocco a\ndes idées.'
        : full ? 'La marmite\nest pleine.' : count > 1 ? 'En couleur,\nce qui va avec.' : 'Tu peux\nmélanger.';
  const dock = Math.max(insets.bottom, 14) + 8;
  // Le centre du tourbillon à l'écran, caméra approchée : la recette en sort.
  const heart = stage.cy * zoom + down;

  return (
    <MotionContext.Provider value={focused}>
      {focused ? <StatusBar style="dark" /> : null}
      <View style={{ flex: 1, backgroundColor: colors.bg, overflow: 'hidden' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width, height: room }, camera]}>
          <Animated.View style={[{ position: 'absolute', left: stage.left, top: 0, width: stage.width, height: room }, back]}>
            {/* Le mur continue au-dessus, en miroir, pour quand la caméra descend. */}
            <View style={{ position: 'absolute', left: 0, right: 0, top: -down, height: down + 1, overflow: 'hidden' }}>
              <Image source={DECOR} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: room, transform: [{ scaleY: -1 }] }} contentFit="fill" accessible={false} />
            </View>
            <Image source={DECOR} allowDownscaling={false} style={{ flex: 1 }} contentFit="fill" priority="high" accessible={false} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width, height: room }, back]}>
            <CookBody stage={stage} motion={cook} />
            <Bowl stage={stage} clock={clock} foods={chosen} blend={blend}>
              <CookSpoon stage={stage} motion={cook} clock={clock} />
              {flights.map((f) => <Floater key={f.id} {...f} {...seatOf(f.id)} stage={stage} clock={clock} drift={drift} still={still} />)}
              {phase === 'choisir' ? null : chosen.map((id, i) => <Chunks key={`${id}-des`} tint={FOODS[id].tint} index={i} count={n} stage={stage} clock={clock} />)}
              {phase === 'choisir' ? flights.map((f) => (f.leaving ? null : <Splash key={`${f.id}-eau`} tint={tintOf(f.id)} x={stage.cx} y={stage.cy} size={stage.food} delay={FLIGHT_MS - 20} still={still} />)) : null}
            </Bowl>
            <CookHand stage={stage} motion={cook} />
          </Animated.View>
        </Animated.View>

        {/* Le frigo */}
        <Animated.View style={[{ position: 'absolute', top: stage.panel, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden' }, panel]}>
          {/* Il reste plein pendant qu'il descend, et n'est vidé qu'une fois sorti de l'écran. */}
          {phase !== 'recettes' ? (
            <Animated.View entering={FadeIn.duration(360)} pointerEvents={phase === 'choisir' ? 'auto' : 'none'} style={{ flex: 1 }}>
              <Shelf chosen={chosen} friends={friends} full={full} bottom={dock + (n ? 84 : 10)} onToggle={toggle} />
            </Animated.View>
          ) : null}
        </Animated.View>

        {phase === 'choisir' ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width, height }}>
            {flights.map((f) => <Flyer key={f.id} {...f} {...seatOf(f.id)} stage={stage} clock={clock} drift={drift} still={still} onGone={land} />)}
          </View>
        ) : null}

        {phase === 'recettes' ? (
            <Splash tint={blend} x={width / 2} y={heart} size={stage.food * 2.3} delay={0} still={still} />
        ) : null}
        {/* Préparées pendant que Brocco mélange : leur arrivée ne fait plus rien construire. */}
        {phase === 'recettes' || ready ? <Results mixes={mixes} born={phase === 'recettes'} from={heart} top={insets.top + 118} bottom={dock} still={still} /> : null}

        <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + TITLE.top, left: 22, right: 124 }}>
          <Headline {...title} />
          {text ? <Animated.View key={text} entering={FadeIn.duration(360)}><AppText variant="label" maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.bold, marginTop: 8, lineHeight: 19, opacity: 0.8 }}>{text}</AppText></Animated.View> : null}
        </View>
        <View style={{ position: 'absolute', top: insets.top + 12, right: 18, flexDirection: 'row', gap: 10 }}>
          {phase === 'recettes' || (phase === 'choisir' && n > 1) ? <Animated.View entering={FadeIn} exiting={FadeOut.duration(100)}><IconButton icon={RotateCcw} label="Recommencer" onPress={restart} /></Animated.View> : null}
          <IconButton icon={X} label="Fermer" onPress={close} />
        </View>

        {phase !== 'recettes' && n ? (
          <Animated.View entering={FadeInDown.duration(300)} exiting={FadeOutDown.duration(200)} pointerEvents={phase === 'choisir' ? 'auto' : 'none'} style={{ position: 'absolute', left: 20, right: 20, bottom: dock }}>
            <Animated.View style={action}>
            {/* Rester appuyé accélère le courant. */}
            <Button label={`Mélanger ${n > 1 ? `ces ${n} aliments` : FOODS[chosen[0]].label.toLowerCase()}`} haptic={false} onPress={launch}
              onPressIn={() => {
                haptics.select();
                rev.set(withTiming(1, { duration: 900, easing: Easing.in(Easing.quad) }));
              }}
              onPressOut={() => rev.set(withTiming(0, { duration: 700 }))} />
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </MotionContext.Provider>
  );
}
