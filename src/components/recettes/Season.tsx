import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptics } from '@/lib/haptics';
import type { Seasoning } from '@/lib/seasonings';

const SALIERE: ImageSource = require('../../../assets/images/cuisine/saliere.webp');
const BURETTE: ImageSource = require('../../../assets/images/cuisine/burette.webp');
/** Durée d'un assaisonnement, et part de ce temps où ça tombe. */
const MS = 1700;
const FROM = 0.2;
const TO = 0.72;

type Pot = { x: number; y: number; rx: number; ry: number };

/** Une pincée après l'autre : la salière se secoue au-dessus de la marmite, la burette verse son filet. */
export function Season({ items, pot, width }: { items: Seasoning[]; pot: Pot; width: number }) {
  const [at, setAt] = useState(0);
  const item = items[at];
  return item ? <Pinch key={at} item={item} wait={at ? 0 : 650} pot={pot} width={width} onDone={() => setAt(at + 1)} /> : null;
}

function Pinch({ item, wait, pot, width, onDone }: { item: Seasoning; wait: number; pot: Pot; width: number; onDone: () => void }) {
  const t = useSharedValue(0);
  const rain = item.kind === 'pluie';
  useEffect(() => {
    t.set(withDelay(wait, withTiming(1, { duration: MS, easing: Easing.linear }, (done) => {
      if (done) scheduleOnRN(onDone);
    })));
    const taps = (rain ? [0.24, 0.36, 0.48, 0.6] : [0.24]).map((k) => setTimeout(haptics.select, wait + MS * k));
    return () => taps.forEach(clearTimeout);
    // Jouée une fois par assaisonnement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const w = width * (rain ? 0.2 : 0.19);
  const h = w * (rain ? 1.68 : 2);
  // Le bec, d'où tout part : un peu à droite, au-dessus du bouillon.
  const spout = { x: pot.x + pot.rx * (rain ? 0.12 : 0.05), y: pot.y - width * 0.33 };
  const tool = useAnimatedStyle(() => {
    const k = t.get();
    const show = interpolate(k, [0, 0.17, 0.8, 1], [0, 1, 1, 0], 'clamp');
    const e = show * show * (3 - 2 * show);
    const shake = rain && k > FROM && k < TO ? Math.sin(((k - FROM) / (TO - FROM)) * Math.PI * 8) : 0;
    return {
      opacity: Math.min(1, show * 2.5),
      // Le haut de l'objet reste au point de chute, le corps pivote autour.
      transformOrigin: 'top',
      transform: [{ translateX: (1 - e) * width * 0.3 + shake * 5 }, { translateY: (1 - e) * -width * 0.12 + shake * 5 }, { rotate: `${-20 - e * (rain ? 108 : 92) + shake * 5}deg` }],
    };
  });
  const bloom = useAnimatedStyle(() => {
    const k = interpolate(t.get(), [FROM + 0.14, 1], [0, 1], 'clamp');
    return { opacity: k === 0 ? 0 : Math.sin(Math.min(1, k * 1.05) * Math.PI) * 0.62, transform: [{ scale: 0.25 + k * 0.75 }] };
  });
  const land = { x: spout.x - pot.rx * 0.1, y: pot.y };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: 102 }}>
      <Animated.View style={[{ position: 'absolute', left: land.x - pot.rx * 0.6, top: land.y - pot.ry * 0.6, width: pot.rx * 1.2, height: pot.ry * 1.2, borderRadius: pot.rx, backgroundColor: item.color }, bloom]} />
      {rain ? GRAINS.map((g, i) => <Grain key={i} grain={g} t={t} color={item.color} from={spout} pot={pot} size={width * 0.0145} />) : <Stream t={t} color={item.color} from={spout} to={pot.y + pot.ry * 0.1} thick={width * 0.017} />}
      <Animated.View style={[{ position: 'absolute', left: spout.x - w / 2, top: spout.y, width: w, height: h }, tool]}>
        <Image source={rain ? SALIERE : BURETTE} style={{ width: w, height: h }} contentFit="contain" contentPosition="top" accessible={false} />
      </Animated.View>
    </View>
  );
}

// Quatre secousses, une bouffée de grains à chacune. Trajectoires fixes : même rendu à chaque fois.
const GRAINS = Array.from({ length: 36 }, (_, i) => ({
  at: FROM + 0.02 + Math.floor(i / 9) * 0.125 + ((i * 37) % 9) * 0.006,
  x: (((i * 61) % 37) / 37 - 0.5) * 1.15, y: (((i * 29) % 31) / 31 - 0.5) * 1.0,
  size: 0.7 + ((i * 17) % 10) / 14, turn: (i * 73) % 360,
}));

function Grain({ grain, t, color, from, pot, size }: { grain: (typeof GRAINS)[number]; t: SharedValue<number>; color: string; from: { x: number; y: number }; pot: Pot; size: number }) {
  const s = size * grain.size;
  const style = useAnimatedStyle(() => {
    const k = (t.get() - grain.at) / 0.19;
    const f = Math.min(1, Math.max(0, k));
    // Une fois posé, le grain flotte un instant puis fond.
    const melt = Math.min(1, Math.max(0, (k - 1) / 0.9));
    return {
      opacity: k <= 0 ? 0 : 1 - melt,
      transform: [
        { translateX: from.x + (pot.x - pot.rx * 0.05 + grain.x * pot.rx * 0.8 - from.x) * f },
        { translateY: from.y + (pot.y + grain.y * pot.ry * 0.8 - from.y) * f * f },
        { rotate: `${grain.turn + f * 200}deg` },
        { scaleY: 1 - melt * 0.6 },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: -s / 2, top: -s / 2, width: s, height: s * 1.15, borderRadius: s * 0.34, backgroundColor: color }, style]} />;
}

function Stream({ t, color, from, to, thick }: { t: SharedValue<number>; color: string; from: { x: number; y: number }; to: number; thick: number }) {
  const long = to - from.y;
  const style = useAnimatedStyle(() => {
    const head = interpolate(t.get(), [FROM, FROM + 0.1], [0, 1], 'clamp');
    const tail = interpolate(t.get(), [TO - 0.02, TO + 0.08], [0, 1], 'clamp');
    return { top: from.y + long * tail * tail, height: Math.max(0, long * (head * head - tail * tail)), transform: [{ scaleX: 1 - Math.sin(t.get() * 60) * 0.08 }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: from.x - thick / 2, width: thick, borderRadius: thick / 2, backgroundColor: color }, style]} />;
}
