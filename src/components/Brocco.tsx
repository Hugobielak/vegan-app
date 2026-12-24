import { useContext, useEffect, useId } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { MotionContext } from '@/components/motion';
import { haptics } from '@/lib/haptics';

export type BroccoMood = 'happy' | 'joy' | 'wow' | 'wave';

const FLORETS: [number, number, number][] = [
  [100, 52, 36], [62, 70, 30], [138, 70, 30], [44, 100, 24], [156, 100, 24], [80, 92, 30], [120, 92, 30], [100, 80, 30],
];
const BUMPS = [[-0.35, -0.2], [0.2, -0.38], [0.38, 0.12], [-0.1, 0.36], [-0.42, 0.18], [0.05, -0.02], [0.6, -0.22], [-0.64, -0.06], [0.28, 0.5], [-0.12, -0.62]];
const ARM_DOWN_LEFT = 'M66 166 C56 172 52 182 56 190';
const ARM_DOWN_RIGHT = 'M134 166 C144 172 148 182 144 190';
const ARM_UP_LEFT = 'M66 164 C52 158 46 144 48 130';
const ARM_UP_RIGHT = 'M134 164 C148 158 154 144 152 130';

type Props = {
  mood?: BroccoMood;
  size?: number;
  label?: string;
  /** Brocco saute quand on le touche. */
  playful?: boolean;
};

/**
 * Brocco, la mascotte. Dessin vectoriel original (viewBox 200 x 240), en calques :
 * ombre, corps, yeux et bras bougent séparément, sur le fil d'interface.
 * Pour passer à des images : remplacer les calques <Svg> par une image par humeur, les mouvements du corps restent.
 */
export function Brocco({ mood = 'happy', size = 120, label = 'Brocco', playful = false }: Props) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const breath = useSharedValue(0);
  const blink = useSharedValue(1);
  const wave = useSharedValue(0);
  const hop = useSharedValue(0);
  const k = size / 200;

  useEffect(() => {
    if (!visible || reduced) return;
    const ease = Easing.inOut(Easing.sin);
    breath.set(withRepeat(withTiming(1, { duration: mood === 'joy' ? 520 : 1700, easing: ease }), -1, true));
    blink.set(withRepeat(withSequence(withDelay(2800, withTiming(0.08, { duration: 80 })), withTiming(1, { duration: 130 })), -1));
    if (mood === 'wave' || mood === 'joy') {
      const beat = mood === 'wave' ? 210 : 260;
      const swing = withSequence(withTiming(1, { duration: beat, easing: ease }), withTiming(-1, { duration: beat * 2, easing: ease }), withTiming(1, { duration: beat * 2, easing: ease }), withTiming(0, { duration: beat, easing: ease }));
      wave.set(withRepeat(withSequence(swing, withDelay(mood === 'wave' ? 1500 : 0, withTiming(0, { duration: 1 }))), -1));
    }
    return () => {
      [breath, blink, wave].forEach(cancelAnimation);
      breath.set(withTiming(0, { duration: 200 }));
      blink.set(1);
      wave.set(withTiming(0, { duration: 200 }));
    };
  }, [blink, breath, mood, reduced, visible, wave]);

  const lift = mood === 'joy' ? 9 : 0;
  const body = useAnimatedStyle(() => ({
    transformOrigin: [100 * k, 224 * k, 0],
    transform: [
      { translateY: -(breath.get() * lift + hop.get() * 26) * k },
      { rotate: `${(breath.get() - 0.5) * 2.4}deg` },
      { scaleX: 1 - breath.get() * 0.012 },
      { scaleY: 1 + breath.get() * 0.022 },
    ],
  }));
  const ground = useAnimatedStyle(() => ({
    transformOrigin: [100 * k, 228 * k, 0],
    transform: [{ scale: 1 - (breath.get() * lift) / 60 - Math.max(0, hop.get()) * 0.3 }],
  }));
  const eyes = useAnimatedStyle(() => ({ transformOrigin: [100 * k, 162 * k, 0], transform: [{ scaleY: blink.get() }] }));
  const leftArm = useAnimatedStyle(() => ({ transformOrigin: [66 * k, 165 * k, 0], transform: [{ rotate: `${mood === 'joy' ? -wave.get() * 9 : 0}deg` }] }));
  const rightArm = useAnimatedStyle(() => ({ transformOrigin: [134 * k, 165 * k, 0], transform: [{ rotate: `${wave.get() * (mood === 'wave' ? 15 : 9)}deg` }] }));

  const jump = () => {
    haptics.tap();
    hop.set(withSequence(withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 7, stiffness: 240, mass: 0.7 })));
  };

  const eye = (cx: number, cy: number, s: number) => (
    <G key={cx}>
      <Ellipse cx={cx} cy={cy} rx={9.6 * s} ry={11.2 * s} fill="#FFFFFF" />
      <Circle cx={cx + 0.5} cy={cy + 1} r={7.8 * s} fill={`url(#${u}ir)`} />
      <Circle cx={cx + 0.5} cy={cy + 1} r={4.2 * s} fill="#1E140C" />
      <Circle cx={cx + 3 * s} cy={cy - 2.8 * s} r={2.7 * s} fill="#FFFFFF" />
      <Circle cx={cx - 2.6 * s} cy={cy + 4.2 * s} r={1.2 * s} fill="#FFFFFF" opacity={0.8} />
    </G>
  );
  const arm = (d: string, side: string) => (
    <Svg width="100%" height="100%" viewBox="0 0 200 240">
      <Defs>
        <LinearGradient id={`${u}${side}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BCE394" /><Stop offset="1" stopColor="#97C872" />
        </LinearGradient>
      </Defs>
      <Path d={d} stroke={`url(#${u}${side})`} strokeWidth={12} fill="none" strokeLinecap="round" />
    </Svg>
  );
  const fill = StyleSheet.absoluteFill;

  return (
    <Pressable disabled={!playful} onPress={jump} accessible={!!label} accessibilityRole="image" accessibilityLabel={label || undefined}
      style={{ width: size, height: size * 1.2 }}>
      <Animated.View style={[fill, ground]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 240">
          <Defs>
            <RadialGradient id={`${u}gr`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#2E2A3A" stopOpacity={0.26} /><Stop offset="1" stopColor="#2E2A3A" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={100} cy={227} rx={58} ry={10} fill={`url(#${u}gr)`} />
        </Svg>
      </Animated.View>

      <Animated.View style={[fill, body]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 240">
          <Defs>
            <RadialGradient id={`${u}fl`} cx="36%" cy="26%" r="76%">
              <Stop offset="0" stopColor="#A9DE82" /><Stop offset="0.5" stopColor="#62AF48" /><Stop offset="1" stopColor="#2B7431" />
            </RadialGradient>
            <RadialGradient id={`${u}bd`} cx="38%" cy="28%" r="82%">
              <Stop offset="0" stopColor="#EDFAD3" /><Stop offset="0.55" stopColor="#BCE392" /><Stop offset="1" stopColor="#83BA60" />
            </RadialGradient>
            <LinearGradient id={`${u}st`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#7FB95F" /><Stop offset="1" stopColor="#B9E08E" />
            </LinearGradient>
            <RadialGradient id={`${u}sh`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d="M80 206 C78 218 80 224 88 224 C96 224 96 216 94 206 Z" fill="#96C671" />
          <Path d="M106 206 C104 216 104 224 112 224 C120 224 122 218 120 206 Z" fill="#96C671" />
          <Path d="M64 140 C62 124 138 124 136 140 C142 170 140 200 120 210 C108 216 92 216 80 210 C60 200 58 170 64 140 Z" fill={`url(#${u}bd)`} />
          <Path d="M126 150 C134 168 132 192 118 206 C130 200 138 186 138 168 C138 158 134 152 126 150 Z" fill="#7FB45C" opacity={0.45} />
          <Ellipse cx={81} cy={194} rx={10} ry={9} fill={`url(#${u}sh)`} opacity={0.6} />
          <Path d="M84 140 C76 124 62 112 54 104 M116 140 C124 124 138 112 146 104 M92 136 C90 120 86 110 82 100 M108 136 C110 120 114 110 118 100"
            stroke={`url(#${u}st)`} strokeWidth={12} fill="none" strokeLinecap="round" />
          {FLORETS.map(([x, y, r], i) => (
            <G key={i}>
              {i > 4 ? <Circle cx={x} cy={y - 1.6} r={r + 1.4} fill="#1F5A28" opacity={0.28} /> : null}
              <Circle cx={x} cy={y} r={r} fill={`url(#${u}fl)`} />
              {BUMPS.map(([dx, dy], j) => (
                <G key={j}>
                  <Circle cx={x + dx * r + 0.8} cy={y + dy * r + 1.4} r={r * 0.17} fill="#2B7431" opacity={0.22} />
                  <Circle cx={x + dx * r} cy={y + dy * r} r={r * 0.17} fill="#8FD06B" opacity={0.42} />
                </G>
              ))}
              <Ellipse cx={x - r * 0.3} cy={y - r * 0.4} rx={r * 0.52} ry={r * 0.36} fill={`url(#${u}sh)`} />
            </G>
          ))}
          <Path d="M77 146 Q85 141 92 145" stroke="#5E9A45" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M108 145 Q115 141 123 146" stroke="#5E9A45" strokeWidth={3} fill="none" strokeLinecap="round" />
          {mood === 'joy' ? (
            <>
              <Path d="M77 164 Q86 153 95 164" stroke="#2A1A0E" strokeWidth={4.2} fill="none" strokeLinecap="round" />
              <Path d="M105 164 Q114 153 123 164" stroke="#2A1A0E" strokeWidth={4.2} fill="none" strokeLinecap="round" />
              <Path d="M87 175 Q100 195 113 175 Z" fill="#6B2A1C" strokeLinejoin="round" stroke="#6B2A1C" strokeWidth={2} />
              <Ellipse cx={100} cy={183} rx={5.5} ry={2.8} fill="#F4927A" />
            </>
          ) : mood === 'wow' ? (
            <Ellipse cx={100} cy={185} rx={5} ry={6.5} fill="#6B2A1C" />
          ) : (
            <Path d="M91 178 Q100 187 109 178" stroke="#5A2A18" strokeWidth={3.2} fill="none" strokeLinecap="round" />
          )}
          <Ellipse cx={73} cy={177} rx={7.5} ry={4.8} fill="#F4927A" opacity={0.48} />
          <Ellipse cx={127} cy={177} rx={7.5} ry={4.8} fill="#F4927A" opacity={0.48} />
        </Svg>

        {mood === 'joy' ? null : (
          <Animated.View style={[fill, eyes]}>
            <Svg width="100%" height="100%" viewBox="0 0 200 240">
              <Defs>
                <RadialGradient id={`${u}ir`} cx="45%" cy="60%" r="60%">
                  <Stop offset="0" stopColor="#A8764A" /><Stop offset="1" stopColor="#4A2E18" />
                </RadialGradient>
              </Defs>
              {eye(86, 162, mood === 'wow' ? 1.14 : 1)}
              {eye(114, 162, mood === 'wow' ? 1.14 : 1)}
            </Svg>
          </Animated.View>
        )}
        <Animated.View style={[fill, leftArm]}>{arm(mood === 'joy' ? ARM_UP_LEFT : ARM_DOWN_LEFT, 'al')}</Animated.View>
        <Animated.View style={[fill, rightArm]}>{arm(mood === 'joy' || mood === 'wave' ? ARM_UP_RIGHT : ARM_DOWN_RIGHT, 'ar')}</Animated.View>
      </Animated.View>
    </Pressable>
  );
}
