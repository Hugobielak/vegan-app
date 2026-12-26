import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Brocco } from '@/components/Brocco';
import { Ripple } from './Flyer';
import { SPOON, SPOON_RATIO } from './layers';
import { BODY_X, DEPTH, FIST_X, FIST_Y, HAND_X, HAND_Y, LEAN, STIR } from './stirFrames';
import { BOWL, ramp, type Clock, type Stage } from './stage';

const BODY: ImageSource = require('../../../assets/images/brocco/touille.webp');
const HAND: ImageSource = require('../../../assets/images/brocco/touille-poing.webp');
/** Dans la vidéo recadrée : le milieu de la marmite et son bord arrière, où Brocco pose la main. */
const POT_X = 191;
const RIM_Y = 369.5;
/** Brocco au repos (Brocco.tsx, cadre de 420 de large) a la tête à la même place et à la même taille que dans la planche. */
const REST = { x: -8, y: 2, width: 420 };
/** Images par seconde : un peu plus vif que la vidéo, qui dure alors juste le temps du mélange. */
const FPS = 26.4;
/** Il commence à remuer une fois la cuillère en main, en secondes après l'appui. */
const START = 0.3;
const WIDER = 0.05;
const TALLER = 0.07;

export type CookMotion = {
  /** Élan du corps : négatif, il se tasse ; positif, il se dresse. */
  hop: SharedValue<number>;
  /** De 0 (la cuillère est posée sur le bord) à 1 (il la tient). */
  take: SharedValue<number>;
  /** De 0 à 1 : il laisse la place à la recette. */
  leave: SharedValue<number>;
};
type Props = { stage: Stage & { back: number }; motion: CookMotion; clock: Clock };

/** Image de la planche, à virgule. */
const beatAt = (mix: number) => {
  'worklet';
  return Math.max(0, Math.min(STIR.frames - 1, (mix - START) * FPS));
};
/** Valeur entre deux images, pour que la cuillère avance à chaque rafraîchissement de l'écran. */
const between = (list: number[], beat: number) => {
  'worklet';
  const i = Math.floor(beat);
  const next = list[Math.min(STIR.frames - 1, i + 1)];
  return list[i] + (next - list[i]) * (beat - i);
};
/** Le corps s'étire depuis le bord de la marmite, qui lui sert d'appui. */
const stretch = (hop: number) => {
  'worklet';
  return [{ scaleX: 1 - hop * WIDER }, { scaleY: 1 + hop * TALLER }];
};

/** Brocco derrière la marmite. Pendant le choix, il est au repos et ne touche à rien ; quand on mélange, la planche où il remue prend la suite. */
export function CookBody({ stage, motion, clock }: Props) {
  const { hop, take, leave } = motion;
  const k = stage.cook;
  const left = stage.cx + (REST.x - POT_X) * k;
  const top = stage.back + 1 + (REST.y - RIM_Y) * k;
  const width = REST.width * k;
  // Il ne s'efface qu'une fois l'autre image entièrement là : on ne voit jamais à travers.
  const rest = useAnimatedStyle(() => ({ opacity: (1 - ramp(take.get(), 0.6, 0.8)) * (1 - leave.get()), transform: stretch(hop.get()) }));
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: stage.back + 2.5, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left, top, transformOrigin: [stage.cx - left, stage.back + 1 - top, 0] }, rest]}>
          <Brocco mood="happy" size={width} label="" />
        </Animated.View>
      </View>
      <Sheet stage={stage} motion={motion} clock={clock} source={BODY} width={STIR.body} height={STIR.height} />
    </>
  );
}

/** Son poing, redessiné devant la cuillère. */
export function CookHand(props: Props) {
  return <Sheet {...props} source={HAND} width={STIR.hand} height={STIR.hand} hand />;
}

function Sheet({ stage, motion: { hop, take, leave }, clock, source, width, height, hand = false }: Props & { source: ImageSource; width: number; height: number; hand?: boolean }) {
  const k = stage.cook;
  const w = width * k;
  const h = height * k;
  const body = useAnimatedStyle(() => ({ opacity: ramp(take.get(), 0.4, 0.6) * (1 - leave.get()), transform: stretch(hop.get()) }));
  const place = useAnimatedStyle(() => {
    const i = Math.floor(beatAt(clock.mix.get()));
    return { transform: [{ translateX: (hand ? HAND_X : BODY_X)[i] * k }, { translateY: hand ? HAND_Y[i] * k : 0 }] };
  });
  const roll = useAnimatedStyle(() => {
    const i = Math.floor(beatAt(clock.mix.get()));
    return { transform: [{ translateX: -(i % STIR.cols) * w }, { translateY: -Math.floor(i / STIR.cols) * h }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: stage.cx - POT_X * k, top: stage.back + 1 - RIM_Y * k, width: STIR.width * k, height: STIR.height * k, transformOrigin: [POT_X * k, RIM_Y * k, 0] }, body]}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h, overflow: 'hidden' }, place]}>
        <Animated.View style={[{ width: w * STIR.cols, height: h * STIR.rows }, roll]}>
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="fill" allowDownscaling={false} priority="high" accessible={false} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** La grande cuillère : posée contre le bord, puis tenue par le poing de Brocco. Elle trempe toujours dans le bouillon : le cadre s'arrête à la surface. */
export function CookSpoon({ stage, motion: { hop, take, leave }, clock }: Props) {
  const k = stage.cook;
  const w = stage.food * 0.53;
  const h = w * SPOON_RATIO;
  /** Ce qui dépasse au-dessus du poing. */
  const grip = w * 0.44;
  const frame = w * 9;
  const box = h * 1.1;
  const rim = stage.back + 1;
  // Au repos : le manche touche le bord arrière gauche, et dépasse d'un peu.
  const edge = { x: stage.cx - stage.rx * 0.8, y: stage.height * ((BOWL.back + BOWL.front) / 2 - ((BOWL.front - BOWL.back) / 2) * 0.67) };
  const dipped = { x: stage.cx - stage.rx * 0.46, y: stage.cy - stage.ry * 0.12 };
  const out = 0.42;
  const laid = { x: edge.x + (edge.x - dipped.x) * out, y: edge.y + (edge.y - dipped.y) * out };
  const pose = (up: number, mix: number, held: number) => {
    'worklet';
    const at = beatAt(mix);
    const wide = mix > 0 ? ramp(mix, 0.1, 0.9) : 0;
    const lerp = (a: number, b: number) => a + (b - a) * held;
    return {
      fx: lerp(laid.x, stage.cx + (between(FIST_X, at) - POT_X) * k * (1 - up * WIDER)),
      fy: lerp(laid.y, rim + (between(FIST_Y, at) - RIM_Y) * k * (1 + up * TALLER)),
      x: lerp(dipped.x, stage.cx + stage.rx * (0.22 + between(LEAN, at) * (0.3 + wide * 0.12))),
      y: lerp(dipped.y, stage.cy + stage.ry * between(DEPTH, at) * (0.3 + wide * 0.24)),
    };
  };
  const surface = useAnimatedStyle(() => {
    const { x, y } = pose(hop.get(), clock.mix.get(), take.get());
    return { opacity: 1 - leave.get(), zIndex: 20 + Math.round(((y - stage.cy) / stage.ry) * 12), transform: [{ translateX: x - frame / 2 }, { translateY: y - box }] };
  });
  const body = useAnimatedStyle(() => {
    const { fx, fy, x, y } = pose(hop.get(), clock.mix.get(), take.get());
    return { transform: [{ translateX: fx - x }, { translateY: fy - y }, { rotate: `${-Math.atan2(x - fx, y - fy)}rad` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: frame, height: box }, surface]}>
      <View style={{ position: 'absolute', left: frame / 2 - w * 0.6, bottom: -w * 0.22, width: w * 1.2, height: w * 0.44 }}><Ripple /></View>
      <View style={{ position: 'absolute', left: 0, top: 0, width: frame, height: box, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: (frame - w) / 2, top: box - grip, width: w, height: h, transformOrigin: [w / 2, grip, 0] }, body]}>
          <Image source={SPOON} style={{ flex: 1 }} contentFit="fill" allowDownscaling={false} accessible={false} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}
