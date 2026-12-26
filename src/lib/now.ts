import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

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
