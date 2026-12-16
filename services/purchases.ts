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
  ios: process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '',
  android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY ?? '',
};

/**
 * True when running inside Expo Go (where native IAP billing isn't linked).
 */
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let isConfigured = false;

export async function initPurchases(): Promise<void> {
  if (isConfigured || isExpoGo) return;

  const apiKey = __DEV__
    ? TEST_STORE_KEY
    : Platform.OS === 'ios'
      ? API_KEYS.ios
      : API_KEYS.android;

  if (!apiKey) {
    console.warn('RevenueCat API key missing in .env');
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
  if (isExpoGo) return false;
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
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) return null;

    return current.lifetime ?? current.availablePackages[0] ?? null;
  } catch (err) {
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
      return { unlocked: false, error: 'Store product unavailable. Try again shortly.' };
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