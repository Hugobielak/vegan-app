import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { CustomerInfo } from 'react-native-purchases';

/** Clé publique de l'app iOS dans RevenueCat (elle commence par « appl_ »). Elle est faite pour être dans l'app. */
const REVENUECAT_IOS_KEY = 'appl_HwUfqtcUJqboxjzNfEdtfQQTAhY';
/** Le droit d'accès créé dans RevenueCat, donné par les quatre abonnements. */
const ENTITLEMENT = 'premium';
/** Identifiants des abonnements dans App Store Connect, selon leur prix. Ils ne se changent plus une fois créés. */
const PRODUCTS: Record<number, string> = {
  19.99: 'vegato_premium_an_1999',
  29.99: 'vegato_premium_an_2999',
  39.99: 'vegato_premium_an_3999',
  6.99: 'vegato_premium_mois_699',
};
const TRIAL_CHECK_MS = 3000;

/** Expo Go et le navigateur n'ont pas les achats d'Apple : on les simule. L'app installée, elle, ne simule jamais. */
export const SIMULATED_PURCHASE = Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const available = !SIMULATED_PURCHASE && Platform.OS === 'ios' && !!REVENUECAT_IOS_KEY;

export type Access = { active: boolean; trial: boolean; renews: boolean };
export type Outcome = { status: 'paid'; access: Access } | { status: 'cancelled' | 'pending' | 'failed' | 'unavailable' };

const accessOf = (info: CustomerInfo): Access => {
  const e = info.entitlements.active[ENTITLEMENT];
  return { active: !!e, trial: e?.periodType === 'TRIAL', renews: !!e?.willRenew };
};

type Sdk = typeof import('react-native-purchases');
let ready: Promise<Sdk> | null = null;
/** Le module n'est chargé que là où il existe, et réglé une seule fois. */
function sdk() {
  ready ??= import('react-native-purchases').then((m) => {
    m.default.configure({ apiKey: REVENUECAT_IOS_KEY });
    return m;
  });
  return ready;
}

/** Suit l'abonnement : à l'ouverture, puis à chaque changement (renouvellement, arrêt, achat sur un autre appareil). */
export async function watchAccess(onChange: (access: Access) => void) {
  if (!available) return;
  try {
    const { default: Purchases } = await sdk();
    Purchases.addCustomerInfoUpdateListener((info) => onChange(accessOf(info)));
    onChange(accessOf(await Purchases.getCustomerInfo()));
  } catch (e) {
    // Sans réseau, on garde le dernier état connu.
    console.warn('Abonnement non vérifié', e);
  }
}

export async function purchase(price: number): Promise<Outcome> {
  if (!available) return { status: 'unavailable' };
  try {
    const { default: Purchases } = await sdk();
    const id = PRODUCTS[price];
    const product = (await Purchases.getProducts([id])).find((p) => p.identifier === id);
    if (!product) return { status: 'unavailable' };
    const access = accessOf((await Purchases.purchaseStoreProduct(product)).customerInfo);
    return access.active ? { status: 'paid', access } : { status: 'failed' };
  } catch (e) {
    const { PURCHASES_ERROR_CODE: codes } = await sdk().catch(() => ({ PURCHASES_ERROR_CODE: null }));
    const code = (e as { code?: string }).code;
    if (codes && code === codes.PURCHASE_CANCELLED_ERROR) return { status: 'cancelled' };
    if (codes && code === codes.PAYMENT_PENDING_ERROR) return { status: 'pending' };
    console.warn('Achat non abouti', e);
    return { status: 'failed' };
  }
}

/** Rend l'abonnement déjà payé avec ce compte Apple. Rien si la vérification échoue. */
export async function restore(): Promise<Access | null> {
  if (!available) return null;
  try {
    return accessOf(await (await sdk()).default.restorePurchases());
  } catch (e) {
    console.warn('Restauration impossible', e);
    return null;
  }
}

/** Apple n'offre l'essai qu'une fois par personne. Dans le doute, on répond non : ne rien promettre de faux. */
export async function trialOffered(): Promise<boolean> {
  if (SIMULATED_PURCHASE) return true;
  if (!available) return false;
  const check = async () => {
    const { default: Purchases, INTRO_ELIGIBILITY_STATUS: status } = await sdk();
    const ids = Object.values(PRODUCTS);
    const found = await Purchases.checkTrialOrIntroductoryPriceEligibility(ids);
    return ids.every((id) => found[id]?.status === status.INTRO_ELIGIBILITY_STATUS_ELIGIBLE);
  };
  const late = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), TRIAL_CHECK_MS));
  return Promise.race([check().catch(() => false), late]);
}

/** La page d'Apple où l'on arrête ou change son abonnement. */
export const manageSubscription = async () => {
  if (available) await (await sdk()).default.showManageSubscriptions();
};
