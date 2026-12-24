import { Image, type ImageSource } from 'expo-image';
import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '@/theme/theme';
import { MIX, POT, type Clock, type Stage } from './stage';

const BACK: ImageSource = require('../../../assets/images/melange/marmite.webp');
const FRONT: ImageSource = require('../../../assets/images/melange/marmite-devant.webp');
const LID: ImageSource = require('../../../assets/images/melange/couvercle.webp');
const BUBBLES = [[-0.26, 0], [0.18, 0.35], [-0.05, 0.6], [0.3, 0.8], [-0.36, 0.45]] as const;
const PUFFS = [-1, 1, -0.6, 0.6, -0.2, 0.25] as const;

type Props = { stage: Stage; clock: Clock; bump: SharedValue<number>; broth: string; children?: ReactNode };

/** La marmite en couches. Ce qu'on lui donne en enfant passe entre la soupe et le bord avant : les aliments tombent vraiment dedans. */
export function Pot({ stage, clock, bump, broth, children }: Props) {
  const { pot, potLeft, potTop } = stage;
  const box = { position: 'absolute', left: potLeft, top: potTop, width: pot, height: pot } as const;
  const shake = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    const time = clock.time.get();
    // Elle tremble doucement avec les aliments, puis très fort, couvercle fermé.
    const cooking = mix > MIX.clang && mix < MIX.pop ? (mix - MIX.clang) / (MIX.pop - MIX.clang) : 0;
    const force = clock.energy.get() * 0.5 + (mix > 0 ? 0.7 : 0) + cooking * 3.4;
    return {
      transformOrigin: [pot / 2, pot * POT.base, 0],
      transform: [
        { translateY: -cooking * Math.abs(Math.sin(time * 23)) * 5 },
        { rotate: `${Math.sin(time * (13 + cooking * 26)) * force}deg` },
        { scaleY: 1 - bump.get() * 0.09 + cooking * 0.04 },
        { scaleX: 1 + bump.get() * 0.05 + cooking * Math.sin(time * 30) * 0.02 },
      ],
    };
  });
  const lid = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    if (mix < MIX.lid) return { opacity: 0, transform: [{ translateY: -300 }] };
    if (mix < MIX.clang) {
      const k = (mix - MIX.lid) / (MIX.clang - MIX.lid);
      return { opacity: Math.min(1, k * 4), transform: [{ translateY: -300 * (1 - k * k) }, { rotate: `${-14 * (1 - k)}deg` }] };
    }
    if (mix < MIX.pop) {
      const k = (mix - MIX.clang) / (MIX.pop - MIX.clang);
      return { opacity: 1, transform: [{ translateY: -Math.abs(Math.sin(mix * 24)) * (2 + k * 13) }, { rotate: `${Math.sin(mix * 31) * (1 + k * 4)}deg` }] };
    }
    const k = Math.min(1, (mix - MIX.pop) / 0.6);
    return { opacity: 1 - Math.max(0, k - 0.7) / 0.3, transform: [{ translateY: -560 * k * (2 - k) }, { translateX: 230 * k }, { rotate: `${k * 420}deg` }] };
  });
  // La soupe prend la couleur de ce qu'on a choisi.
  const tint = useAnimatedStyle(() => ({ backgroundColor: withTiming(broth, { duration: 500 }) }), [broth]);
  const w = pot * POT.brothWidth;
  const swirl = useAnimatedStyle(() => ({ transform: [{ rotate: `${clock.phase.get() * 46}deg` }] }));

  return (
    <>
      <Animated.View pointerEvents="none" style={[box, shake]}>
        <Image source={BACK} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
        <View style={{ position: 'absolute', left: (pot - w) / 2, top: pot * POT.broth - w / 2, width: w, height: w, transform: [{ scaleY: POT.brothFlat }] }}>
          <Animated.View style={[{ flex: 1, borderRadius: w / 2, overflow: 'hidden' }, tint]}>
            <Animated.View style={[{ flex: 1 }, swirl]}>
              <Svg width={w} height={w} viewBox="0 0 100 100">
                <Path d="M50 50c6-8 18-2 17 8S50 76 38 70 24 46 32 34s30-18 44-6 18 36 8 50" stroke={colors.white} strokeOpacity={0.42} strokeWidth={5} strokeLinecap="round" fill="none" />
                <Path d="M50 50c-6 8-18 2-17-8S50 24 62 30s14 24 6 36" stroke={colors.white} strokeOpacity={0.24} strokeWidth={4} strokeLinecap="round" fill="none" />
              </Svg>
            </Animated.View>
          </Animated.View>
        </View>
        {BUBBLES.map(([x, lag], i) => <Bubble key={i} x={pot / 2 + x * w} y={pot * POT.broth} lag={lag} clock={clock} color={broth} />)}
      </Animated.View>
      {children}
      <Animated.View pointerEvents="none" style={[box, shake]}>
        <Image source={FRONT} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [pot / 2, pot * 0.44, 0] }, lid]}>
          <Image source={LID} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
        </Animated.View>
      </Animated.View>
      {PUFFS.map((side, i) => <Puff key={i} side={side} index={i} stage={stage} clock={clock} />)}
    </>
  );
}

/** Plus il y a d'aliments, plus ça bouillonne. */
function Bubble({ x, y, lag, clock, color }: { x: number; y: number; lag: number; clock: Clock; color: string }) {
  const style = useAnimatedStyle(() => {
    const energy = clock.energy.get();
    const k = (clock.time.get() * (0.55 + energy * 0.7) + lag) % 1;
    return { opacity: energy > lag * 0.7 && energy > 0 ? Math.sin(k * Math.PI) : 0, transform: [{ translateY: -k * (14 + energy * 26) }, { scale: 0.4 + k * 0.9 }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: x - 6, top: y - 6, width: 12, height: 12, borderRadius: 6, backgroundColor: color, borderWidth: 1.5, borderColor: colors.veil }, style]} />;
}

/** Nuages de vapeur : sous le couvercle, puis d'un coup quand il saute. */
function Puff({ side, index, stage, clock }: { side: number; index: number; stage: Stage; clock: Clock }) {
  const id = `n${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const style = useAnimatedStyle(() => {
    const mix = clock.mix.get();
    if (mix < MIX.clang) return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.2 }] };
    const burst = mix > MIX.pop;
    const k = burst ? Math.min(1, (mix - MIX.pop) / 0.9) : ((mix - MIX.clang) * 1.9 + index / 6) % 1;
    const far = burst ? 2 : 1;
    return {
      opacity: Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)) * 0.95,
      transform: [
        { translateX: side * (stage.pot * 0.27 + k * 58 * far) },
        { translateY: -k * (burst ? 150 : 46) },
        { scale: 0.4 + k * (burst ? 2.1 : 1) },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: stage.cx - 40, top: stage.mouth - 34, width: 80, height: 80 }, style]}>
      <Svg width={80} height={80} viewBox="0 0 80 80">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.white} stopOpacity={0.95} /><Stop offset="0.55" stopColor={colors.white} stopOpacity={0.6} /><Stop offset="1" stopColor={colors.white} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={40} cy={40} r={40} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}
