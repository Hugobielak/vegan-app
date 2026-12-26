import { createContext } from 'react';

/** Faux quand l'écran est caché : les animations en boucle se mettent en pause (batterie). */
export const MotionContext = createContext(true);
