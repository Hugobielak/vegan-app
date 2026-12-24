import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { ChevronLeft } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText, IconButton } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { Seal } from '@/components/Object3D';
import { PRINT, Print } from '@/components/Print';
import type { ScanVerdict } from '@/lib/database.types';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme/theme';

const WAIT: ImageSource = require('../../assets/images/brocco/anim-cloche-attente.webp');
const OPEN: ImageSource = require('../../assets/images/brocco/anim-cloche-ouvre.webp');
/** Pas vegan : la même cloche, mais Brocco goûte l'air et grimace. */
const YUCK: ImageSource = require('../../assets/images/brocco/anim-grimace.webp');
const POSE: ImageSource = require('../../assets/images/brocco/cloche.webp');
/** Cadre des images de la cloche, ligne de sol, et centre de l'assiette une fois la cloche levée. */
const FRAME = { ratio: 600 / 504, floor: 0.9375, plate: { x: 0.54, y: 0.76 } };

const FLOOD: Record<ScanVerdict, string> = { vegan: colors.green, non_vegan: colors.roseInk, vegetarien: colors.honey, inconnu: colors.lavInk };
/** Le visage de Brocco une fois le verdict tombé. Vide : il garde la cloche en l'air, ravi si c'est vegan, dégoûté sinon. */
const AFTER: Record<ScanVerdict, BroccoMood | null> = { vegan: null, non_vegan: null, vegetarien: 'worried', inconnu: 'wow' };

// Compté depuis le début du geste : la cloche dégage l'assiette, le sceau tombe, la fiche prend le relais.
const LIFT = 720;
const SLAM = LIFT + 420;
const LEAVE = SLAM + 1900;
/** La grimace mérite d'être vue un peu plus longtemps. */
const YUCK_EXTRA = 500;
/** Suspense : la cloche reste fermée au moins ce temps, même si la réponse est immédiate. */
const HOLD = 1100;
const LEAVE_MS = 440;

export type Served = { verdict: ScanVerdict; title: string; name: string; image?: string };
type Spot = { x: number; y: number };
type Props = {
  /** Vide tant que la fiche n'est pas arrivée : Brocco patiente, cloche fermée. */
  served: Served | null;
  /** Où le tirage et le sceau vont se poser dans la fiche (centres). */
  print: Spot;
  seal: Spot & { size: number };
  onBack: () => void;
  onDone: () => void;
};

/** La révélation d'un nouveau scan : Brocco soulève sa cloche, et le produit en sort avec son verdict. */
export function Serve({ served, print, seal, onBack, onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [held, setHeld] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const open = loaded && !held;
  const [landed, setLanded] = useState(false);
  const leaving = useRef(false);
  const flood = useSharedValue(0);
  const pop = useSharedValue(0);
  const slam = useSharedValue(0);
  const leave = useSharedValue(0);

  // Brocco occupe le bas de l'écran ; ce qui sort de l'assiette prend la place au-dessus de lui.
  const tall = Math.min(height * 0.49, width * 1.06);
  const top = height - insets.bottom * 0.5 - height * 0.045 - tall * FRAME.floor;
  const wide = tall * FRAME.ratio;
  const plate = { x: width / 2 + (FRAME.plate.x - 0.5) * wide, y: top + FRAME.plate.y * tall };
  const room = top - insets.top - 14;
  const long = (served?.title.length ?? 0) > 14;
  const words = long ? { size: 36, line: 39, lines: 2 } : { size: Math.min(54, width * 0.138), line: Math.min(60, width * 0.154), lines: 1 };
  const heroHeight = Math.min(212, room - words.line * words.lines - 30);
  const hero = { x: width / 2, y: insets.top + 14 + heroHeight / 2, scale: heroHeight / PRINT.height };
  const big = served?.image ? heroHeight * 0.6 : heroHeight * 1.04;
  const stamp = served?.image ? { x: hero.x - heroHeight * 0.44, y: hero.y - heroHeight * 0.2 } : hero;
  const reach = Math.hypot(width, height);

  const go = () => {
    if (leaving.current) return;
    leaving.current = true;
    leave.set(withTiming(1, { duration: LEAVE_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) scheduleOnRN(onDone);
    }));
  };
  const start = () => setLoaded(true);
  useEffect(() => {
    const id = setTimeout(() => setHeld(false), HOLD);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    // Si l'animation tarde à se charger, le verdict n'attend pas.
    if (!served || held) return;
    const late = setTimeout(() => setLoaded(true), 900);
    return () => clearTimeout(late);
  }, [held, served]);

  useEffect(() => {
    if (!open) return;
    flood.set(withDelay(LIFT, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
    pop.set(withDelay(LIFT, withSpring(1, { damping: 13, stiffness: 120, mass: 0.8 })));
    slam.set(withDelay(SLAM - 220, withTiming(1, { duration: 220, easing: Easing.in(Easing.cubic) })));
    const lift = setTimeout(haptics.tap, LIFT);
    const hit = setTimeout(() => {
      setLanded(true);
      (served?.verdict === 'vegan' ? haptics.success : haptics.warning)();
    }, SLAM);
    const end = setTimeout(() => go(), LEAVE + (served?.verdict === 'non_vegan' ? YUCK_EXTRA : 0));
    return () => [lift, hit, end].forEach(clearTimeout);
    // Jouée une seule fois, quand la cloche se lève.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const veil = useAnimatedStyle(() => ({ opacity: 1 - leave.get() }));
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: flood.get() }] }));
  const rays = useAnimatedStyle(() => ({ opacity: pop.get() * 0.2, transform: [{ scale: 0.4 + pop.get() * 0.6 }] }));
  const keep = useAnimatedStyle(() => ({ opacity: interpolate(slam.get(), [0.7, 1], [1, 0], 'clamp') }));
  const change = useAnimatedStyle(() => ({ opacity: interpolate(slam.get(), [0.7, 1], [0, 1], 'clamp') }));
  // Le tirage jaillit de l'assiette en arc, puis file se poser sur le podium de la fiche.
  const product = useAnimatedStyle(() => {
    const k = pop.get();
    const out = leave.get();
    const x = plate.x + (hero.x - plate.x) * k;
    const y = plate.y + (hero.y - plate.y) * k;
    const size = 0.12 + (hero.scale - 0.12) * k;
    return {
      opacity: Math.min(1, k * 8),
      transform: [
        { translateX: x + (print.x - x) * out - PRINT.width / 2 },
        { translateY: y + (print.y - y) * out - PRINT.height / 2 },
        { scale: size + (1 - size) * out },
        { rotate: `${(1 - k) * 28}deg` },
      ],
    };
  });
  const mark = useAnimatedStyle(() => {
    const out = leave.get();
    return {
      opacity: Math.min(1, slam.get() * 4),
      transform: [
        { translateX: stamp.x + (seal.x - stamp.x) * out - big / 2 },
        { translateY: stamp.y + (seal.y - stamp.y) * out - big / 2 },
        { scale: interpolate(slam.get(), [0, 1], [2.6, 1]) * interpolate(out, [0, 1], [1, seal.size / big]) },
        { rotate: `${-34 + slam.get() * 24}deg` },
      ],
    };
  });

  const after = served ? AFTER[served.verdict] : null;
  const box = { position: 'absolute', left: (width - wide) / 2, top, width: wide, height: tall } as const;

  return (
    <Animated.View exiting={FadeOut.duration(220)} style={StyleSheet.absoluteFill}>
      <Pressable accessible={false} onPress={() => served && go()} style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.camera }, veil]}>
          <Spotlight width={width} height={height} floor={top + tall * FRAME.floor} />
          {served ? (
            <Animated.View style={[{ position: 'absolute', left: plate.x - reach, top: plate.y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: FLOOD[served.verdict] }, disc]} />
          ) : null}
          <Animated.View style={[{ position: 'absolute', left: hero.x - reach * 0.62, top: hero.y - reach * 0.62 }, rays]}><Rays size={reach * 1.24} on={open} /></Animated.View>

          <View style={{ ...box, top: top + tall * 0.9, height: tall * 0.08 }}>
            <Svg width="100%" height="100%" viewBox="0 0 100 10" preserveAspectRatio="none">
              <Defs><RadialGradient id="sol" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor={colors.camera} stopOpacity={0.5} /><Stop offset="1" stopColor={colors.camera} stopOpacity={0} /></RadialGradient></Defs>
              <Ellipse cx={50} cy={5} rx={28} ry={5} fill="url(#sol)" />
            </Svg>
          </View>
          <Animated.View style={[box, after ? keep : null]}>
            {open ? null : <Image source={WAIT} placeholder={POSE} placeholderContentFit="contain" useAppleWebpCodec={false} contentFit="contain" style={StyleSheet.absoluteFill} accessible={false} />}
            {served && !held ? <Image source={served.verdict === 'non_vegan' ? YUCK : OPEN} onDisplay={start} useAppleWebpCodec={false} contentFit="contain" style={[StyleSheet.absoluteFill, { opacity: open ? 1 : 0 }]} accessible={false} /> : null}
          </Animated.View>
          {after ? (
            <Animated.View style={[{ position: 'absolute', left: (width - tall / 1.2) / 2, top }, change]}><Brocco mood={after} size={tall / 1.2} label="" /></Animated.View>
          ) : null}

          {served ? null : (
            <Animated.View entering={FadeIn.delay(260).duration(300)} exiting={FadeOut.duration(160)} style={{ position: 'absolute', left: 24, right: 24, top: top - 124 }}>
              <AppText variant="display" accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: colors.white }}>Et c’est…</AppText>
            </Animated.View>
          )}
          {served && landed ? (
            <Animated.View entering={ZoomIn.springify().damping(13).stiffness(210)} style={{ position: 'absolute', left: 20, right: 20, top: insets.top + 14 + heroHeight + 18 }}>
              <AppText variant="display" adjustsFontSizeToFit numberOfLines={words.lines} style={{ fontSize: words.size, lineHeight: words.line, letterSpacing: -1.8, textAlign: 'center', color: served.verdict === 'vegetarien' ? colors.ink : colors.white }}>{served.title}</AppText>
            </Animated.View>
          ) : null}
        </Animated.View>

        {served?.image ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, product]}><Print uri={served.image} label={served.name} still /></Animated.View> : null}
        {served ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, mark]}><Seal verdict={served.verdict} size={big} /></Animated.View> : null}
        {landed && served?.verdict === 'vegan' ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: hero.y * 2 }}><Confetti /></View> : null}
      </Pressable>
      {served ? null : <View style={{ position: 'absolute', top: insets.top + 10, left: 18 }}><IconButton icon={ChevronLeft} label="Retour" onPress={onBack} /></View>}
    </Animated.View>
  );
}

/** Un rond de lumière sur Brocco, dans le noir : on attend le lever de rideau. */
function Spotlight({ width, height, floor }: { width: number; height: number; floor: number }) {
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="halo" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor={colors.lavInk} stopOpacity={0.95} /><Stop offset="1" stopColor={colors.lavInk} stopOpacity={0} /></RadialGradient>
        <RadialGradient id="piste" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor={colors.lav} stopOpacity={0.42} /><Stop offset="1" stopColor={colors.lav} stopOpacity={0} /></RadialGradient>
      </Defs>
      <Ellipse cx={width / 2} cy={floor - width * 0.5} rx={width * 0.95} ry={width * 1.02} fill="url(#halo)" />
      <Ellipse cx={width / 2} cy={floor - 4} rx={width * 0.56} ry={width * 0.13} fill="url(#piste)" />
    </Svg>
  );
}

const WEDGES = Array.from({ length: 14 }, (_, i) => {
  const point = (a: number) => `${50 + Math.cos(a) * 50} ${50 + Math.sin(a) * 50}`;
  const a = (i / 14) * Math.PI * 2;
  return `M50 50L${point(a)}L${point(a + Math.PI / 14)}Z`;
}).join('');

function Rays({ size, on }: { size: number; on: boolean }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    turn.set(withRepeat(withTiming(360, { duration: 26_000, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [on, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs><RadialGradient id="rayon" gradientUnits="userSpaceOnUse" cx={50} cy={50} r={50}><Stop offset="0" stopColor={colors.white} stopOpacity={1} /><Stop offset="0.9" stopColor={colors.white} stopOpacity={0} /></RadialGradient></Defs>
        <Path d={WEDGES} fill="url(#rayon)" />
      </Svg>
    </Animated.View>
  );
}
