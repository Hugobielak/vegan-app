import { useContext, useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { MotionContext } from '@/components/motion';
import { haptics } from '@/lib/haptics';

/**
 * happy : au repos · wave : salue (animé) · joy : saute de joie (vegan, réussite) · wow : cherche à la loupe (à vérifier, chargement)
 * worried : inquiet (pas vegan, erreur) · chef : toque et cuillère (recette)
 */
export type BroccoMood = 'happy' | 'joy' | 'wow' | 'wave' | 'worried' | 'chef';

// Toutes les images partagent le même cadre (5 x 6) et la même ligne de sol : on peut changer d'humeur sans saut.
const STILL: Record<Exclude<BroccoMood, 'wave'>, ImageSource> = {
  happy: require('../../assets/images/brocco/happy.webp'),
  joy: require('../../assets/images/brocco/joy.webp'),
  wow: require('../../assets/images/brocco/wow.webp'),
  worried: require('../../assets/images/brocco/worried.webp'),
  chef: require('../../assets/images/brocco/chef.webp'),
};
const WAVING: ImageSource = require('../../assets/images/brocco/salut.webp');

type Props = {
  mood?: BroccoMood;
  size?: number;
  label?: string;
  /** Brocco saute quand on le touche. */
  playful?: boolean;
};

/** Brocco, la mascotte. L'image donne l'expression, les mouvements du corps sont faits ici, sur le fil d'interface. */
export function Brocco({ mood = 'happy', size = 120, label = 'Brocco', playful = false }: Props) {
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const moving = visible && !reduced;
  // Le salut animé ne tourne que s'il est à l'écran ; sinon, l'image fixe suffit.
  const clip = mood === 'wave' && moving;
  const loop = useSharedValue(0);
  const hop = useSharedValue(0);
  const unit = size / 200;
  const height = size * 1.2;

  useEffect(() => {
    if (!moving || clip) return;
    const beat = (to: number, duration: number, easing = Easing.inOut(Easing.sin)) => withTiming(to, { duration, easing });
    if (mood === 'joy') {
      loop.set(withRepeat(withSequence(beat(1, 300, Easing.out(Easing.quad)), beat(0, 280, Easing.in(Easing.quad)), withDelay(90, beat(0, 1))), -1));
    } else if (mood === 'worried') {
      loop.set(withRepeat(withSequence(beat(1, 90), beat(-1, 140), beat(1, 140), beat(0, 90), withDelay(1300, beat(0, 1))), -1));
    } else {
      loop.set(withRepeat(withSequence(beat(1, 1500), beat(0, 1500)), -1));
    }
    return () => {
      cancelAnimation(loop);
      loop.set(withTiming(0, { duration: 160 }));
    };
  }, [clip, loop, mood, moving]);

  const body = useAnimatedStyle(() => {
    const t = loop.get();
    const jump = mood === 'joy' ? t * 20 : 0;
    const swing = mood === 'worried' ? t * 1.6 : mood === 'wow' ? (t - 0.5) * 5 : mood === 'joy' ? 0 : (t - 0.5) * 2;
    const breathe = mood === 'worried' || mood === 'joy' ? 0 : t;
    return {
      transformOrigin: [size / 2, height * 0.94, 0],
      transform: [
        { translateY: -(jump + hop.get() * 30) * unit },
        { rotate: `${swing}deg` },
        { scaleX: 1 - breathe * 0.012 },
        { scaleY: 1 + breathe * 0.024 },
      ],
    };
  });
  const ground = useAnimatedStyle(() => {
    const air = (mood === 'joy' ? 0.2 + loop.get() * 0.25 : 0) + Math.max(0, hop.get()) * 0.3;
    return { opacity: 1 - air, transform: [{ scale: 1 - air * 0.8 }] };
  });

  const jump = () => {
    haptics.tap();
    hop.set(withSequence(withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 7, stiffness: 240, mass: 0.7 })));
  };

  return (
    <Pressable disabled={!playful} onPress={jump} accessible={!!label} accessibilityRole="image" accessibilityLabel={label || undefined} style={{ width: size, height }}>
      <Animated.View style={[{ position: 'absolute', left: size * 0.2, right: size * 0.2, top: height * 0.895, height: height * 0.085 }, ground]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 16" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="ombre" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#2A2633" stopOpacity={0.3} /><Stop offset="1" stopColor="#2A2633" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={50} cy={8} rx={50} ry={8} fill="url(#ombre)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, body]}>
        <Image source={clip ? WAVING : STILL[mood === 'wave' ? 'happy' : mood]} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
      </Animated.View>
    </Pressable>
  );
}
