import { useEffect, useId } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '@/theme/theme';

const WEDGES = Array.from({ length: 14 }, (_, i) => {
  const point = (a: number) => `${50 + Math.cos(a) * 50} ${50 + Math.sin(a) * 50}`;
  const a = (i / 14) * Math.PI * 2;
  return `M50 50L${point(a)}L${point(a + Math.PI / 14)}Z`;
}).join('');

/** Des rayons de lumière qui tournent lentement. */
export function Rays({ size, on }: { size: number; on: boolean }) {
  const id = useId();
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
        <Defs><RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={50} cy={50} r={50}><Stop offset="0" stopColor={colors.white} stopOpacity={1} /><Stop offset="0.9" stopColor={colors.white} stopOpacity={0} /></RadialGradient></Defs>
        <Path d={WEDGES} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}
