import { useEffect, useRef, useState } from 'react';
import type { TextProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui';

/** Un nombre qui défile jusqu'à sa nouvelle valeur. Le lecteur d'écran lit tout de suite la valeur finale. */
export function CountUp({ value, format, duration = 700, ...props }: { value: number; format: (n: number) => string; duration?: number } & Parameters<typeof AppText>[0] & TextProps) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    const t0 = Date.now();
    let id = 0;
    const tick = () => {
      const k = reduced ? 1 : Math.min(1, (Date.now() - t0) / duration);
      from.current = start + (value - start) * (1 - (1 - k) ** 3);
      setShown(from.current);
      if (k < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [duration, reduced, value]);
  return <AppText {...props} accessibilityLabel={format(value)}>{format(shown)}</AppText>;
}
