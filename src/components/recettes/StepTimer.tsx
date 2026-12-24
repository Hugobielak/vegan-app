import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Pause, Play, Plus, RotateCcw } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { AppText, PressableScale } from '@/components/ui';
import { addMinute, clearTimer, clock, pauseTimer, resumeTimer, secondsLeft, startTimer, type Timer } from '@/lib/cooking';
import { colors, fonts, lift } from '@/theme/theme';

const Ring = Animated.createAnimatedComponent(Circle);
const SIZE = 56;
const R = 25;
const AROUND = 2 * Math.PI * R;
export const TIMER_HEIGHT = 72;

/** Le minuteur de l'étape, posé sous la marmite : un anneau qui se vide autour du bouton, et le temps en grand. */
export function StepTimer({ step, seconds, timer, now }: { step: number; seconds: number; timer: Timer | undefined; now: number }) {
  const small = useWindowDimensions().width < 360;
  const left = timer ? secondsLeft(timer, now) : seconds;
  const running = !!timer && timer.endsAt !== null;
  const part = Math.min(1, left / Math.max(seconds, left, 1));
  const full = useSharedValue(part);
  useEffect(() => {
    full.set(withTiming(part, { duration: 400 }));
  }, [full, part]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: AROUND * (1 - full.get()) }));
  const Icon = running ? Pause : Play;
  const press = () => (!timer ? startTimer(step, seconds) : running ? pauseTimer(step) : resumeTimer(step));
  return (
    <Animated.View key={step} entering={FadeInDown.duration(320)} exiting={FadeOut.duration(120)}
      style={[{ height: TIMER_HEIGHT, borderRadius: TIMER_HEIGHT / 2, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 12 }, lift, { shadowOpacity: 0.12 }]}>
      <PressableScale accessibilityLabel={`${!timer ? 'Lancer le minuteur' : running ? 'Mettre en pause' : 'Reprendre le minuteur'}, ${clock(left)}`} onPress={press} scaleTo={0.97}
        style={{ flex: 1, height: TIMER_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: small ? 9 : 14 }}>
        <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.line} strokeWidth={5} fill="none" />
            <Ring cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.green} strokeWidth={5} strokeLinecap="round" fill="none" strokeDasharray={AROUND} animatedProps={ring} />
          </Svg>
          <Icon size={21} color={colors.green} fill={colors.green} />
        </View>
        <AppText maxFontSizeMultiplier={1} style={{ fontFamily: fonts.black, fontSize: (left >= 3600 ? 27 : 33) - (small ? 5 : 0), lineHeight: 40, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>{clock(left)}</AppText>
      </PressableScale>
      {timer ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Small icon={Plus} text={small ? '1' : '1 min'} hint="Ajouter une minute" onPress={() => addMinute(step)} />
          <Small icon={RotateCcw} hint="Remettre à zéro" onPress={() => clearTimer(step)} />
        </View>
      ) : <AppText variant="label" style={{ color: colors.muted, paddingRight: 10 }}>Minuteur</AppText>}
    </Animated.View>
  );
}

function Small({ icon: Icon, text, hint, onPress }: { icon: typeof Play; text?: string; hint: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={hint} onPress={onPress} hitSlop={4} style={{ height: 44, minWidth: 44, paddingHorizontal: text ? 12 : 0, borderRadius: 22, backgroundColor: colors.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Icon size={16} color={colors.ink} strokeWidth={2.8} />
      {text ? <AppText variant="label" style={{ fontSize: 15 }}>{text}</AppText> : null}
    </PressableScale>
  );
}
