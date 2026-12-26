import { Platform } from 'react-native';
import { SensorType, useAnimatedReaction, useAnimatedSensor, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

/** Inclinaison du téléphone de gauche à droite, de -1 à 1, lissée. Elle donne du relief aux décors. */
function usePhoneTilt(): SharedValue<number> {
  const tilt = useSharedValue(0);
  const reduced = useReducedMotion();
  const gravity = useAnimatedSensor(SensorType.GRAVITY, { interval: 32 });
  useAnimatedReaction(
    () => gravity.sensor.get().x,
    (x) => {
      const target = reduced ? 0 : Math.max(-1, Math.min(1, x / 4.5));
      tilt.set(tilt.get() + (target - tilt.get()) * 0.16);
    },
  );
  return tilt;
}

const useNoTilt = (): SharedValue<number> => useSharedValue(0);
// Le navigateur demande une autorisation pour ce capteur : les décors y restent fixes.
export const useTilt = Platform.OS === 'web' ? useNoTilt : usePhoneTilt;
