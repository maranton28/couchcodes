import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { CheatCatalogManifest, UserCheatState } from '../types/cheats';
import bundledCatalog from '../assets/data/cheats_gta6.json';
import {
  checkProStatus,
  getProPackage,
  hasProEntitlement,
  initPurchases,
  isExpoGo,
  isPurchasesConfigured,
  purchaseProLifetime,
  restoreProPurchases,
} from '../services/purchases';

const USER_STATE_KEY = '@couchcodes:user_state_v1';
const REVIEW_PROMPT_KEY = '@couchcodes:review_requested_v1';
const REVIEW_ACTION_COUNT_KEY = '@couchcodes:review_action_count_v1';

const DEFAULT_USER_STATE: UserCheatState = {
  unlockedCheatIds: ['gta6_money_250k', 'gta6_body_armor', 'gta6_cycle_weather'],
  favoriteCheatIds: ['gta6_money_250k'],
  selectedConsole: 'PS5',
  hideSecondaryConsole: false,
  speechRate: 0.85,
  isPro: false,
  hasSeenBriefing: false,
};

const maybeRequestReview = async () => {
  try {
    const alreadyPrompted = await AsyncStorage.getItem(REVIEW_PROMPT_KEY);
    if (alreadyPrompted === 'true') {
      return;
    }

    const rawCount = await AsyncStorage.getItem(REVIEW_ACTION_COUNT_KEY);
    const nextCount = (rawCount ? parseInt(rawCount, 10) : 0) + 1;
    await AsyncStorage.setItem(REVIEW_ACTION_COUNT_KEY, String(nextCount));
    
    if (nextCount < 3) return;

    console.log('[Review] Reached 3 unlocks! Checking StoreReview availability...');
    const isAvailable = await StoreReview.isAvailableAsync();
    console.log('[Review] StoreReview.isAvailableAsync():', isAvailable);
    if (!isAvailable) return;

    // Slight delay so the checkmark animation finishes cleanly first
    setTimeout(async () => {
      try {
        console.log('[Review] Calling StoreReview.requestReview()...');
        await StoreReview.requestReview();
        await AsyncStorage.setItem(REVIEW_PROMPT_KEY, 'true');
        console.log('[Review] Request finished and saved flag.');
      } catch (err) {
        console.warn('Store review prompt failed:', err);
      }
    }, 600);
  } catch (err) {
    console.warn('Store review check failed:', err);
  } 
};

interface AppContextValue {
  catalog: CheatCatalogManifest;
  userState: UserCheatState;
  proModalReason: string | null;
  proPriceString: string;
  isPurchasing: boolean;
  openProModal: (reason: string) => void;
  closeProModal: () => void;
  toggleUnlocked: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setConsole: (platform: 'PS5' | 'XBOX') => void;
  setHideSecondaryConsole: (hide: boolean) => void;
  setSpeechRate: (rate: number) => void;
  unlockPro: () => Promise<void>;
  restorePurchases: () => Promise<void>;
  dismissBriefing: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const staticCatalog = bundledCatalog as CheatCatalogManifest;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const catalog = staticCatalog;
  const [userState, setUserState] = useState<UserCheatState>(DEFAULT_USER_STATE);
  const [proModalReason, setProModalReason] = useState<string | null>(null);
  const [proPackage, setProPackage] = useState<PurchasesPackage | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const persistUser = (next: UserCheatState) => {
    setUserState(next);
    AsyncStorage.setItem(USER_STATE_KEY, JSON.stringify(next)).catch(() => {});
  };

  useEffect(() => {
    let mounted = true;
    let customerInfoListener: ((info: any) => void) | null = null;

    (async () => {
      // 1. Load cached local state immediately (supports offline Pro access)
      let currentUser = DEFAULT_USER_STATE;
      try {
        const savedUserRaw = await AsyncStorage.getItem(USER_STATE_KEY);
        if (savedUserRaw) {
          currentUser = { ...DEFAULT_USER_STATE, ...JSON.parse(savedUserRaw) };
          if (mounted) setUserState(currentUser);
        }
      } catch {
        // Ignore corrupted local storage and use defaults
      }

      // 2. Initialize RevenueCat & verify entitlement
      await initPurchases();
      if (!mounted) return;

      if (!isExpoGo && isPurchasesConfigured()) {
        customerInfoListener = (info: any) => {
          if (hasProEntitlement(info)) {
            setUserState((prev) => {
              const next = { ...prev, isPro: true };
              AsyncStorage.setItem(USER_STATE_KEY, JSON.stringify(next)).catch(() => {});
              return next;
            });
          }
        };
        Purchases.addCustomerInfoUpdateListener(customerInfoListener);
      }

      const [livePro, pkg] = await Promise.all([checkProStatus(), getProPackage()]);

      if (mounted) {
        if (pkg) setProPackage(pkg);
        if (livePro && !currentUser.isPro) {
          persistUser({ ...currentUser, isPro: true });
        }
      }
    })();

    return () => {
      mounted = false;
      if (customerInfoListener) {
        Purchases.removeCustomerInfoUpdateListener(customerInfoListener);
      }
    };
  }, []);

  const toggleUnlocked = (id: string) => {
    Haptics.selectionAsync();
    const exists = userState.unlockedCheatIds.includes(id);
    const unlockedCheatIds = exists
      ? userState.unlockedCheatIds.filter((item) => item !== id)
      : [...userState.unlockedCheatIds, id];
    persistUser({ ...userState, unlockedCheatIds });

    if (!exists) {
      maybeRequestReview();
    }
  };

  const toggleFavorite = (id: string) => {
    const exists = userState.favoriteCheatIds.includes(id);
    const favoriteLimit = userState.isPro ? 6 : 2;
    if (!exists && userState.favoriteCheatIds.length >= favoriteLimit) {
      setProModalReason(
        userState.isPro
          ? 'Your Chaos Bar can hold up to 6 favorites.'
          : 'Pin up to 6 favorites to your Chaos Bar with Pro.'
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const favoriteCheatIds = exists
      ? userState.favoriteCheatIds.filter((item) => item !== id)
      : [...userState.favoriteCheatIds, id];
    persistUser({ ...userState, favoriteCheatIds });
  };

  const setConsole = (selectedConsole: 'PS5' | 'XBOX') => {
    Haptics.selectionAsync();
    persistUser({ ...userState, selectedConsole });
  };

  const setHideSecondaryConsole = (hideSecondaryConsole: boolean) => {
    Haptics.selectionAsync();
    persistUser({ ...userState, hideSecondaryConsole });
  };

  const setSpeechRate = (speechRate: number) => {
    persistUser({ ...userState, speechRate });
  };

  const unlockPro = async () => {
    if (isPurchasing) return;
    setIsPurchasing(true);

    const result = await purchaseProLifetime(proPackage);
    setIsPurchasing(false);

    if (result.unlocked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      persistUser({ ...userState, isPro: true });
      setProModalReason(null);
    } else if (!result.cancelled) {
      Alert.alert(
        'Purchase Incomplete',
        result.error ?? 'Purchase succeeded, but the Pro entitlement did not activate.'
      );
    }
  };

  const restorePurchases = async () => {
    if (isPurchasing) return;
    setIsPurchasing(true);

    const result = await restoreProPurchases();
    setIsPurchasing(false);

    if (result.unlocked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      persistUser({ ...userState, isPro: true });
      setProModalReason(null);
      Alert.alert('Restored', 'Your Pro unlock has been restored.');
    } else {
      Alert.alert(
        'No Purchase Found',
        result.error ?? 'No previous Pro purchase was found for this store account.'
      );
    }
  };

  const dismissBriefing = () => {
    persistUser({ ...userState, hasSeenBriefing: true });
  };

  const proPriceString = proPackage?.product.priceString ?? '$1.99';

  return (
    <AppContext.Provider
      value={{
        catalog,
        userState,
        proModalReason,
        proPriceString,
        isPurchasing,
        openProModal: setProModalReason,
        closeProModal: () => setProModalReason(null),
        toggleUnlocked,
        toggleFavorite,
        setConsole,
        setHideSecondaryConsole,
        setSpeechRate,
        unlockPro,
        restorePurchases,
        dismissBriefing,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};