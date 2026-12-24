import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Food3D, type FoodId } from '@/components/Food3D';
import { diveAt, FLYER, MIX, type Clock, type Stage } from './stage';

export type Point = { x: number; y: number };
export type Flight = { id: FoodId; from: Point; leaving: boolean };
export type Layer = 'back' | 'inside' | 'front';

const lerp = (a: number, b: number, k: number) => {
  'worklet';
  return a + (b - a) * k;
};

/** L'avancée d'un aliment (0 : étagère, 1 : ronde) et sa place dans la ronde. Ses copies démarrent ensemble, donc restent superposées. */
function useDrive(leaving: boolean, index: number, count: number, settled: boolean, onGone?: () => void) {
  const fly = useSharedValue(settled ? 1 : 0);
  const slot = useSharedValue(count ? index / count : 0);
  useEffect(() => {
    if (leaving) {
      fly.set(withTiming(0, { duration: 420, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done && onGone) scheduleOnRN(onGone);
      }));
    } else fly.set(withDelay(90, withTiming(1, { duration: 680, easing: Easing.out(Easing.cubic) })));
    // Le trajet part une seule fois par changement de sens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  useEffect(() => {
    if (!leaving) slot.set(withSpring(index / count, { damping: 16, stiffness: 90 }));
  }, [count, index, leaving, slot]);
  return { fly, slot };
}

type Props = Flight & { index: number; count: number; layer: Layer; stage: Stage; clock: Clock; still: boolean; onGone: (id: FoodId) => void };

/**
 * Un aliment qui saute de l'étagère, tourne autour de Brocco, puis plonge.
 * Il est dessiné dans trois couches (derrière Brocco, dans la marmite, devant) et une seule est visible à la fois.
 */
export function Flyer({ id, from, leaving, index, count, layer, stage, clock, still, onGone }: Props) {
  const drive = useDrive(leaving, index, count, layer === 'inside', layer === 'front' ? () => onGone(id) : undefined);
  const style = useAnimatedStyle(() => {
    const fly = drive.fly.get();
    const mix = clock.mix.get();
    const time = clock.time.get();
    const energy = clock.energy.get();
    const beat = clock.beat.get();
    const angle = drive.slot.get() * Math.PI * 2 + (still ? 0.6 : clock.phase.get());
    const depth = Math.sin(angle);

    // La ronde : une ellipse vue de face, qui se resserre quand on mélange.
    const tight = mix > 0 ? Math.min(1, mix / MIX.swirl) : 0;
    const radius = 1 + beat * 0.12 - tight * 0.3;
    const wobble = still ? 0 : Math.sin(time * (3 + energy * 4) + index * 1.9) * (4 + energy * 9);
    const ox = stage.cx + Math.cos(angle) * stage.rx * radius;
    const oy = stage.cy + depth * stage.ry * radius + wobble - beat * 16 - tight * 26;

    let x = lerp(from.x, ox, fly);
    let y = lerp(from.y, oy, fly) - Math.sin(Math.PI * fly) * 70;
    let size = lerp(1.12, 1 + depth * 0.17, fly) + Math.sin(Math.PI * Math.min(1, fly * 1.4)) * 0.3 + beat * 0.08;
    let turn = still ? 0 : Math.sin(time * (2.2 + energy * 3) + index) * (7 + energy * 12) + (1 - fly) * fly * 300 * (index % 2 ? 1 : -1);
    let where: Layer = fly > 0.96 && depth < 0 ? 'back' : 'front';
    let opacity = 1;

    // Le plongeon : monter au-dessus de la marmite, puis tomber derrière son bord.
    const dive = mix > 0 ? Math.min(1, Math.max(0, (mix - diveAt(index, count)) / MIX.dive)) : 0;
    if (dive > 0) {
      const top = stage.mouth - 128;
      const up = Math.min(1, dive / 0.5);
      const down = Math.max(0, (dive - 0.5) / 0.5);
      const ease = up * (2 - up);
      x = lerp(ox, stage.cx + (index % 3 - 1) * 16 * (1 - down), ease);
      y = down > 0 ? lerp(top, stage.mouth + 62, down * down) : lerp(oy, top, ease);
      size = lerp(size, 0.98, ease) - down * 0.24;
      turn += ease * 40 + down * 170;
      where = dive > 0.34 ? 'inside' : where;
      opacity = dive >= 1 ? 0 : 1;
    }
    return {
      opacity: where === layer ? opacity : 0,
      transform: [{ translateX: x - FLYER / 2 }, { translateY: y - FLYER / 2 }, { rotate: `${turn}deg` }, { scale: size }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: FLYER, height: FLYER }, style]}>
      <Food3D id={id} size={FLYER} />
    </Animated.View>
  );
}
