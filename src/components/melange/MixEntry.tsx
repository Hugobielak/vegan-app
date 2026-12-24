import { useContext, useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { Food3D, type FoodId } from '@/components/Food3D';
import { MotionContext } from '@/components/motion';
import { colors, lift, radius } from '@/theme/theme';

const CREW: FoodId[] = ['tomate', 'avocat', 'champignon', 'aubergine', 'citron'];

/** Entrée du mélangeur : les aliments font la ola, l'un après l'autre. */
export function MixEntry() {
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const moving = visible && !reduced;
  useEffect(() => {
    if (!moving) return;
    t.set(0);
    t.set(withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [moving, t]);
  return (
    <PressableScale accessibilityLabel="Mélanger mes aliments pour trouver une recette" scaleTo={0.98} onPress={() => router.push('/melange')}
      style={[{ height: 206, borderRadius: radius.xl, backgroundColor: colors.butter }, lift]}>
      <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden', padding: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="title" style={{ fontSize: 25, lineHeight: 29, letterSpacing: -0.9 }}>Réveille ton frigo</AppText>
            <AppText variant="label" style={{ color: colors.butterInk }}>Mélange, Brocco trouve la recette.</AppText>
          </View>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowRight size={21} color={colors.white} strokeWidth={2.6} />
          </View>
        </View>
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: -8, flexDirection: 'row', justifyContent: 'space-between' }}>
          {CREW.map((id, i) => <Peek key={id} id={id} index={i} t={t} />)}
        </View>
      </View>
    </PressableScale>
  );
}

function Peek({ id, index, t }: { id: FoodId; index: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (t.get() - index * 0.07) / 0.2));
    const up = Math.sin(k * Math.PI);
    return { transform: [{ translateY: -up * 20 }, { rotate: `${Math.sin(k * Math.PI * 2) * 9}deg` }, { scaleY: 1 + up * 0.06 }] };
  });
  return <Animated.View style={[{ width: '20%', alignItems: 'center', transformOrigin: 'bottom' }, style]}><Food3D id={id} size={84} /></Animated.View>;
}
