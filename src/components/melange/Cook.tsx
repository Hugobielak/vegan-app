import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Ripple } from './Flyer';
import { SPOON, SPOON_RATIO } from './layers';
import { BODY_X, DEPTH, FIST_X, FIST_Y, HAND_X, HAND_Y, LEAN, STIR } from './stirFrames';
import { ramp, type Clock, type Stage } from './stage';

const BODY: ImageSource = require('../../../assets/images/brocco/touille.webp');
const HAND: ImageSource = require('../../../assets/images/brocco/touille-poing.webp');
/** Dans la vidéo recadrée : le milieu de la marmite et son bord arrière, où Brocco pose la main. */
const POT_X = 191;
const RIM_Y = 369.5;

export type CookMotion = {
  /** Image de la planche, à virgule : jusqu'à STIR.rest il cligne des yeux, ensuite il remue. */
  beat: SharedValue<number>;
  /** Élan du corps : négatif, il se tasse ; positif, il se dresse. */
  hop: SharedValue<number>;
  /** Respiration, qui s'ajoute à l'élan. */
  breath: SharedValue<number>;
  /** De 0 à 1 : il laisse la place à la recette. */
  leave: SharedValue<number>;
};
type Props = { stage: Stage & { back: number }; motion: CookMotion };

const frameOf = (beat: number) => {
  'worklet';
  return Math.max(0, Math.min(STIR.frames - 1, Math.floor(beat)));
};
/** Valeur entre deux images, pour que la cuillère avance à chaque rafraîchissement de l'écran. */
const between = (list: number[], beat: number) => {
  'worklet';
  const i = frameOf(beat);
  const next = list[Math.min(STIR.frames - 1, i + 1)];
  return list[i] + (next - list[i]) * Math.min(1, Math.max(0, beat - i));
};
const WIDER = 0.05;
const TALLER = 0.07;

/** Brocco derrière la marmite, une main sur le bord. Au repos, il respire et cligne des yeux ; il ne remue que pendant le mélange. */
export function CookBody({ stage, motion }: Props) {
  return <Sheet stage={stage} motion={motion} source={BODY} width={STIR.body} height={STIR.height} />;
}

/** Son poing, redessiné devant la cuillère. */
export function CookHand({ stage, motion }: Props) {
  return <Sheet stage={stage} motion={motion} source={HAND} width={STIR.hand} height={STIR.hand} hand />;
}

function Sheet({ stage, motion: { beat, hop, breath, leave }, source, width, height, hand = false }: Props & { source: ImageSource; width: number; height: number; hand?: boolean }) {
  const k = stage.cook;
  const w = width * k;
  const h = height * k;
  // Tout le corps s'étire depuis le bord de la marmite, qui lui sert d'appui.
  const body = useAnimatedStyle(() => {
    const up = hop.get() + breath.get();
    return { opacity: 1 - leave.get(), transform: [{ scaleX: 1 - up * WIDER }, { scaleY: 1 + up * TALLER }] };
  });
  const place = useAnimatedStyle(() => {
    const i = frameOf(beat.get());
    return { transform: [{ translateX: (hand ? HAND_X : BODY_X)[i] * k }, { translateY: hand ? HAND_Y[i] * k : 0 }] };
  });
  const roll = useAnimatedStyle(() => {
    const i = frameOf(beat.get());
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

/** La grande cuillère : tenue par le poing de Brocco, elle trempe dans le bouillon et mène le courant. Le cadre s'arrête à la surface. */
export function CookSpoon({ stage, motion: { beat, hop, breath, leave }, clock }: Props & { clock: Clock }) {
  const k = stage.cook;
  const w = stage.food * 0.53;
  const h = w * SPOON_RATIO;
  /** Ce qui dépasse au-dessus du poing. */
  const grip = w * 0.44;
  const frame = w * 9;
  const box = h * 1.1;
  const rim = stage.back + 1;
  const pose = (at: number, up: number, mix: number) => {
    'worklet';
    const wide = mix > 0 ? ramp(mix, 0.1, 0.9) : 0;
    return {
      fx: stage.cx + (between(FIST_X, at) - POT_X) * k * (1 - up * WIDER),
      fy: rim + (between(FIST_Y, at) - RIM_Y) * k * (1 + up * TALLER),
      x: stage.cx + stage.rx * (0.22 + between(LEAN, at) * (0.3 + wide * 0.12)),
      y: stage.cy + stage.ry * between(DEPTH, at) * (0.3 + wide * 0.24),
    };
  };
  const surface = useAnimatedStyle(() => {
    const { x, y } = pose(beat.get(), hop.get() + breath.get(), clock.mix.get());
    return { opacity: 1 - leave.get(), zIndex: 20 + Math.round(((y - stage.cy) / stage.ry) * 12), transform: [{ translateX: x - frame / 2 }, { translateY: y - box }] };
  });
  const body = useAnimatedStyle(() => {
    const { fx, fy, x, y } = pose(beat.get(), hop.get() + breath.get(), clock.mix.get());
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
