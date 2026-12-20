import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import Purchases, {
  CustomerInfo,
  LOG_LEVEL,
  PurchasesPackage,
} from 'react-native-purchases';

export const ENTITLEMENT_ID = 'couchcodes_pro';

const TEST_STORE_KEY = 'test_qPttKgFSewORlUCkIpuYpDBeqDK';

const API_KEYS = {
  ios:
    process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ||
    process.env.EXPO_PUBLIC_RC_IOS_KEY ||
    '',
  android:
    process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ||
    process.env.EXPO_PUBLIC_RC_ANDROID_KEY ||
    '',
};

/**
 * True when running inside Expo Go (where native IAP billing isn't linked).
 */
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let isConfigured = false;
let lastOfferingsError: string | null = null;

function isValidApiKey(key: string): boolean {
  return Boolean(key) && !key.includes('YOUR_PUBLIC');
}

export function isPurchasesConfigured(): boolean {
  return isConfigured;
}

export async function initPurchases(): Promise<void> {
  if (isConfigured || isExpoGo) return;

  const apiKey = __DEV__
    ? TEST_STORE_KEY
    : Platform.OS === 'ios'
      ? API_KEYS.ios
      : API_KEYS.android;

  if (!isValidApiKey(apiKey)) {
    console.warn(
      `RevenueCat ${Platform.OS} API key missing or placeholder in eas.json / .env`
    );
    return;
  }

  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  }

  Purchases.configure({ apiKey });
  isConfigured = true;
}

export function hasProEntitlement(info: CustomerInfo): boolean {
  return Boolean(info.entitlements.active[ENTITLEMENT_ID]);
}

/**
 * Checks RevenueCat's locally cached + server CustomerInfo for active Pro status.
 */
export async function checkProStatus(): Promise<boolean> {
  if (isExpoGo || !isConfigured) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return hasProEntitlement(info);
  } catch {
    return false;
  }
}

/**
 * Fetches the Lifetime ($1.99) package so the UI can display the user's local currency.
 */
export async function getProPackage(): Promise<PurchasesPackage | null> {
  if (isExpoGo) return null;
  if (!isConfigured) {
    await initPurchases();
    if (!isConfigured) {
      lastOfferingsError = 'Store billing is not configured (missing RevenueCat API key).';
      return null;
    }
  }

  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) {
      lastOfferingsError = 'No active offering returned from store.';
      return null;
    }

    const pkg = current.lifetime ?? current.availablePackages[0] ?? null;
    lastOfferingsError = pkg ? null : 'Current offering has no available packages.';
    return pkg;
  } catch (err: any) {
    lastOfferingsError = err?.message ?? 'Failed to load store offerings.';
    console.warn('Failed to fetch RevenueCat offerings:', err);
    return null;
  }
}

/**
 * Triggers the native Apple Pay / Google Play Billing sheet.
 * Returns { unlocked: true } on success, or { unlocked: false, cancelled: true } if user backed out.
 */
export async function purchaseProLifetime(
  pkg?: PurchasesPackage | null
): Promise<{ unlocked: boolean; cancelled?: boolean; error?: string }> {
  if (isExpoGo) {
    // Allows UI testing inside Expo Go without crashing
    return { unlocked: true };
  }

  try {
    const targetPackage = pkg ?? (await getProPackage());
    if (!targetPackage) {
      return {
        unlocked: false,
        error: lastOfferingsError ?? 'Store product unavailable. Try again shortly.',
      };
    }

    const { customerInfo } = await Purchases.purchasePackage(targetPackage);
    return { unlocked: hasProEntitlement(customerInfo) };
  } catch (e: any) {
    if (e?.userCancelled) {
      return { unlocked: false, cancelled: true };
    }
    return {
      unlocked: false,
      error: e?.message ?? 'Purchase could not be completed.',
    };
  }
}

/**
 * Restores prior non-consumable purchases on a new device or reinstall.
 */
export async function restoreProPurchases(): Promise<{
  unlocked: boolean;
  error?: string;
}> {
  if (isExpoGo) return { unlocked: false, error: 'Restore requires a development/store build.' };
  if (!isConfigured) {
    await initPurchases();
    if (!isConfigured) {
      return {
        unlocked: false,
        error: 'Store billing is not configured (missing RevenueCat API key).',
      };
    }
  }

  try {
    const customerInfo = await Purchases.restorePurchases();
    return { unlocked: hasProEntitlement(customerInfo) };
  } catch (e: any) {
    return {
      unlocked: false,
      error: e?.message ?? 'Unable to restore purchases.',
    };
  }
}
