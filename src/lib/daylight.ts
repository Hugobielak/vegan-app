import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export type Daylight = 'jour' | 'soir' | 'nuit';

/** Heure du coucher du soleil en France, mois par mois, à l'heure de la montre. */
const SUNSET = [17, 18, 19, 20, 21, 22, 22, 21, 20, 19, 17, 17];

/** Le soleil se couche plus tôt en hiver : le décor de l'accueil fait pareil. Le « soir » dure deux heures. */
export function daylightAt(now: Date): Daylight {
  const h = now.getHours();
  const sunset = SUNSET[now.getMonth()];
  if (h < 7 || h >= sunset + 2) return 'nuit';
  return h >= sunset ? 'soir' : 'jour';
}

/** L'heure de l'écran, remise à jour chaque minute et au retour dans l'app. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const clock = setInterval(tick, 60_000);
    const back = AppState.addEventListener('change', (state) => { if (state === 'active') tick(); });
    return () => { clearInterval(clock); back.remove(); };
  }, []);
  return now;
}
