import { useAuth } from './auth';
import { dayKey } from './habits';
import { createStore } from './store';
import { cancelTrialReminder } from './trial';

/** Prix par an au choix, mêmes fonctions pour tous. Validés par Hugo, comme le prix au mois. */
export const PRICES = [19.99, 29.99, 39.99];
export const SUGGESTED_PRICE = 29.99;
export const MONTHLY_PRICE = 6.99;
const FREE_MIXES_PER_DAY = 1;

/**
 * Achat simulé, gardé sur le téléphone. Les vrais achats passeront par RevenueCat, qui ne marche pas dans Expo Go :
 * il suffira alors de remplacer `buyPremium` et `cancelPremium`, et de lire `profile.premium`.
 */
type Premium = { price: number | null; mixes: { day: string; count: number } };
const store = createStore<Premium>('premium.v1', { price: null, mixes: { day: '', count: 0 } });

/** À passer à faux avec les vrais achats : le rappel de fin d'essai pourra alors partir. */
export const SIMULATED_PURCHASE: boolean = true;

export const buyPremium = (price: number) => store.set({ ...store.get(), price });
export const cancelPremium = () => {
  store.set({ ...store.get(), price: null });
  void cancelTrialReminder();
};

/** L'état à l'instant présent, pour les actions qui suivent juste un achat. */
export const justBought = () => store.get().price !== null;

export function usePremium() {
  const { profile } = useAuth();
  const { price } = store.useValue();
  return { premium: profile.premium || price !== null, simulated: price !== null };
}

/** Compte un mélange, ou répond non si ceux du jour sont faits. */
export function takeFreeMix() {
  const s = store.get();
  const count = s.mixes.day === dayKey() ? s.mixes.count : 0;
  if (count >= FREE_MIXES_PER_DAY) return false;
  store.set({ ...s, mixes: { day: dayKey(), count: count + 1 } });
  return true;
}
