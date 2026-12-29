import { Linking, Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { CustomerInfo } from 'react-native-purchases';

/** Clés publiques de l'app dans RevenueCat, une par store. Elles sont faites pour être dans l'app. */
const REVENUECAT_KEYS: Partial<Record<typeof Platform.OS, string>> = {
  ios: 'appl_HwUfqtcUJqboxjzNfEdtfQQTAhY',
  android: 'goog_zbcnUFaDFVZKuGnyRQhxwkQSYXy',
};
const API_KEY = REVENUECAT_KEYS[Platform.OS];
/** Le droit d'accès créé dans RevenueCat, donné par les quatre abonnements. */
const ENTITLEMENT = 'premium';
/** Identifiants des abonnements chez Apple et Google, selon leur prix. Ils ne se changent plus une fois créés. */
const PRODUCTS: Record<number, string> = {
  19.99: 'vegato_premium_an_1999',
  29.99: 'vegato_premium_an_2999',
  39.99: 'vegato_premium_an_3999',
  6.99: 'vegato_premium_mois_699',
};
const TRIAL_CHECK_MS = 3000;
const ANDROID = Platform.OS === 'android';
/** Chez Google, le prix est dans le « forfait de base » de l'abonnement, à créer dans Play Console avec ces noms. */
const BASE_PLANS: Record<number, string> = { 19.99: 'annuel', 29.99: 'annuel', 39.99: 'annuel', 6.99: 'mensuel' };
/** L'identifiant que rend RevenueCat : « abonnement » chez Apple, « abonnement:forfait » chez Google. */
const storeId = (price: number) => (ANDROID ? `${PRODUCTS[price]}:${BASE_PLANS[price]}` : PRODUCTS[price]);

/** Expo Go et le navigateur n'ont pas les achats du store : on les simule. L'app installée, elle, ne simule jamais. */
export const SIMULATED_PURCHASE = Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const available = !SIMULATED_PURCHASE && !!API_KEY;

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
  if (!API_KEY) throw new Error('Pas de clé RevenueCat pour cette plateforme');
  const apiKey = API_KEY;
  ready ??= import('react-native-purchases').then((m) => {
    m.default.configure({ apiKey });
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
    const product = (await Purchases.getProducts([PRODUCTS[price]])).find((p) => p.identifier === storeId(price));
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

/** Rend l'abonnement déjà payé avec ce compte Apple ou Google. Rien si la vérification échoue. */
export async function restore(): Promise<Access | null> {
  if (!available) return null;
  try {
    return accessOf(await (await sdk()).default.restorePurchases());
  } catch (e) {
    console.warn('Restauration impossible', e);
    return null;
  }
}

/** Les stores n'offrent l'essai qu'une fois par personne. Dans le doute, on répond non : ne rien promettre de faux. */
export async function trialOffered(): Promise<boolean> {
  if (SIMULATED_PURCHASE) return true;
  if (!available) return false;
  const check = async () => {
    const { default: Purchases, INTRO_ELIGIBILITY_STATUS: status } = await sdk();
    const ids = Object.values(PRODUCTS);
    if (ANDROID) {
      // Google ne rend l'offre d'essai que si la personne y a droit.
      const products = await Purchases.getProducts(ids);
      return Object.keys(PRODUCTS).every((price) => !!products.find((p) => p.identifier === storeId(Number(price)))?.defaultOption?.freePhase);
    }
    const found = await Purchases.checkTrialOrIntroductoryPriceEligibility(ids);
    return ids.every((id) => found[id]?.status === status.INTRO_ELIGIBILITY_STATUS_ELIGIBLE);
  };
  const late = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), TRIAL_CHECK_MS));
  return Promise.race([check().catch(() => false), late]);
}

const PLAY_SUBSCRIPTIONS_URL = 'https://play.google.com/store/account/subscriptions?package=com.vegato.app';
/** La page du store où l'on arrête ou change son abonnement. */
export const manageSubscription = async () => {
  if (!available) return;
  if (ANDROID) await Linking.openURL(PLAY_SUBSCRIPTIONS_URL).catch(() => {});
  else await (await sdk()).default.showManageSubscriptions();
};
