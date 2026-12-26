import type { ReactNode } from 'react';
import { MotionContext, useScreenMotion } from '@/components/motion';

/** À poser autour d'un écran : ses animations en boucle s'arrêtent quand il est caché ou qu'une fenêtre est ouverte. */
export function ScreenMotion({ on = true, children }: { on?: boolean; children: ReactNode }) {
  const moving = useScreenMotion();
  return <MotionContext.Provider value={moving && on}>{children}</MotionContext.Provider>;
}
