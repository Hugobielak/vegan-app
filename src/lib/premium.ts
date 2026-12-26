import { purchase, restore, SIMULATED_PURCHASE, watchAccess, type Access } from './achats';
import { useAuth } from './auth';
import { isFree } from './gratuit';
import { dayKey } from './habits';
import type { Recipe } from './recipes';
import { createStore } from './store';
import { cancelTrialReminder } from './trial';

/** Prix par an au choix, mêmes fonctions pour tous. Validés par Hugo, comme le prix au mois. */
export const PRICES = [19.99, 29.99, 39.99];
export const SUGGESTED_PRICE = 29.99;
export const MONTHLY_PRICE = 6.99;
const FREE_MIXES_PER_DAY = 1;

/** `price` : l'achat simulé d'Expo Go. `active` : le vrai abonnement, d'après RevenueCat, gardé pour les moments sans réseau. */
type Premium = { price: number | null; active?: boolean; mixes: { day: string; count: number }; offered?: string[] };
const store = createStore<Premium>('premium.v1', { price: null, mixes: { day: '', count: 0 } });
const isPremium = (s: Premium) => (SIMULATED_PURCHASE ? s.price !== null : !!s.active);

export const simulatePurchase = (price: number) => store.set({ ...store.get(), price });
export const cancelSimulated = () => {
  store.set({ ...store.get(), price: null });
  void cancelTrialReminder();
};

function setAccess({ active, trial, renews }: Access) {
  if (!!store.get().active !== active) store.set({ ...store.get(), active });
  // Essai arrêté ou déjà fini : le rappel n'a plus lieu d'être.
  if (!trial || !renews) void cancelTrialReminder();
}
/** À lancer une fois, à l'ouverture de l'app. */
export const watchPremium = () => watchAccess(setAccess);

export async function buyPremium(price: number) {
  const outcome = await purchase(price);
  if (outcome.status === 'paid') setAccess(outcome.access);
  return outcome;
}
/** Vrai : abonnement retrouvé. Faux : aucun. Rien : vérification impossible. */
export async function restorePremium() {
  const access = await restore();
  if (access) setAccess(access);
  return access && access.active;
}

/** L'état à l'instant présent, pour les actions qui suivent juste un achat. */
export const justBought = () => isPremium(store.get());

export function usePremium() {
  const { profile } = useAuth();
  const s = store.useValue();
  const mine = isPremium(s);
  const premium = profile.premium || mine;
  return { premium, simulated: SIMULATED_PURCHASE && mine, opens: (r: Recipe) => premium || isFree(r, s.offered ?? []) };
}

/** Offre une recette pour de bon : le premier dîner choisi à l'accueil, et la première idée du mélange gratuit. */
export function offerRecipe(id: string) {
  const s = store.get();
  if (!s.offered?.includes(id)) store.set({ ...s, offered: [...(s.offered ?? []), id] });
}

/** Compte un mélange, ou répond non si ceux du jour sont faits. */
export function takeFreeMix() {
  const s = store.get();
  const count = s.mixes.day === dayKey() ? s.mixes.count : 0;
  if (count >= FREE_MIXES_PER_DAY) return false;
  store.set({ ...s, mixes: { day: dayKey(), count: count + 1 } });
  return true;
}
