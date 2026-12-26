import { useContext, useEffect, useEffectEvent, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image, type ImageSource, type ImageStyle } from 'expo-image';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { MotionContext } from '@/components/motion';
import { haptics } from '@/lib/haptics';

/**
 * happy : au repos · wave : salue · joy : saute de joie (vegan, réussite) · wow : cherche à la loupe (à vérifier, chargement)
 * worried : inquiet (pas vegan, erreur) · chef : goûte à la cuillère (recette) · stir : remue une marmite vide · proud : lève une médaille d'or
 */
export type BroccoMood = 'happy' | 'joy' | 'wow' | 'wave' | 'worried' | 'chef' | 'stir' | 'proud';

const POSE: ImageSource = require('../../assets/images/brocco/pose.webp');

/**
 * Chaque humeur a son animation (24 images par seconde, en boucle), l'image affichée pendant qu'elle se charge,
 * et l'image fixe pour le partage et pour les téléphones qui réduisent les animations.
 * Toutes partagent le même cadre (5 x 6) et la même ligne de sol : on peut changer d'humeur sans saut.
 */
const MOODS: Record<BroccoMood, { clip: ImageSource; first: ImageSource; still: ImageSource }> = {
  happy: { clip: require('../../assets/images/brocco/anim-repos.webp'), first: POSE, still: require('../../assets/images/brocco/happy.webp') },
  wave: { clip: require('../../assets/images/brocco/anim-salut.webp'), first: POSE, still: require('../../assets/images/brocco/happy.webp') },
  joy: { clip: require('../../assets/images/brocco/anim-joie.webp'), first: POSE, still: require('../../assets/images/brocco/joy.webp') },
  wow: still(require('../../assets/images/brocco/wow.webp'), require('../../assets/images/brocco/anim-loupe.webp')),
  worried: still(require('../../assets/images/brocco/worried.webp'), require('../../assets/images/brocco/anim-inquiet.webp')),
  chef: { clip: require('../../assets/images/brocco/anim-gouter.webp'), first: require('../../assets/images/brocco/chef-pose.webp'), still: require('../../assets/images/brocco/chef.webp') },
  proud: { clip: require('../../assets/images/brocco/anim-medaille.webp'), first: require('../../assets/images/brocco/proud-pose.webp'), still: require('../../assets/images/brocco/proud.webp') },
  stir: still(require('../../assets/images/brocco/stir.webp'), require('../../assets/images/brocco/anim-marmite.webp')),
};
function still(image: ImageSource, clip: ImageSource) {
  return { clip, first: image, still: image };
}

/** Durée du saut de joie, qui commence et finit dans la pose de repos. */
const JOY_MS = 144 * 42;

type Props = {
  mood?: BroccoMood;
  size?: number;
  label?: string;
  /** Brocco saute de joie quand on le touche. */
  playful?: boolean;
};

/** Brocco, la mascotte. Son animation ne tourne que si l'écran est visible. */
export function Brocco({ mood: asked = 'happy', size = 120, label = 'Brocco', playful = false }: Props) {
  const visible = useContext(MotionContext);
  const reduced = useReducedMotion();
  const moving = visible && !reduced;
  const [cheering, setCheering] = useState(false);
  const [ready, setReady] = useState<BroccoMood | null>(null);
  const mood = cheering ? 'joy' : asked;
  const { clip, first, still: fixed } = MOODS[mood];
  const playing = moving && ready === mood;
  const hop = useSharedValue(0);
  const height = size * 1.2;

  useEffect(() => {
    if (!cheering) return;
    const end = setTimeout(() => setCheering(false), JOY_MS);
    return () => clearTimeout(end);
  }, [cheering]);

  // Le petit rebond répond tout de suite au doigt, le temps que le saut de joie se lance.
  const body = useAnimatedStyle(() => ({
    transformOrigin: [size / 2, height * 0.94, 0],
    transform: [{ scaleX: 1 + hop.get() * 0.05 }, { scaleY: 1 - hop.get() * 0.07 }],
  }));

  const jump = () => {
    haptics.tap();
    hop.set(withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 9, stiffness: 260, mass: 0.7 })));
    if (moving) setCheering(true);
  };

  return (
    <Pressable disabled={!playful} onPress={jump} accessible={!!label} accessibilityRole="image" accessibilityLabel={label || undefined} style={{ width: size, height }}>
      <View style={{ position: 'absolute', left: size * 0.2, right: size * 0.2, top: height * 0.895, height: height * 0.085 }}>
        <Svg width="100%" height="100%" viewBox="0 0 100 16" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="ombre" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#2A2633" stopOpacity={0.3} /><Stop offset="1" stopColor="#2A2633" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={50} cy={8} rx={50} ry={8} fill="url(#ombre)" />
        </Svg>
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, body]}>
        {playing ? null : <Image source={moving ? first : fixed} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />}
        {moving ? (
          // Le saut dépasse du cadre : son image est plus haute d'un cinquième. Le décodeur d'Apple lit mal les longues animations WebP.
          <Clip key={mood} source={clip} onReady={(on) => setReady(on ? mood : null)}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: mood === 'joy' ? height * 1.2 : height, opacity: playing ? 1 : 0 }} />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

function Clip({ source, onReady, style }: { source: ImageSource; onReady: (on: boolean) => void; style: ImageStyle }) {
  // L'image fixe reprend sa place dès que l'animation s'en va.
  const gone = useEffectEvent(() => onReady(false));
  useEffect(() => () => gone(), []);
  return <Image source={source} onDisplay={() => onReady(true)} useAppleWebpCodec={false} contentFit="contain" accessible={false} style={style} />;
}
