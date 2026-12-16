import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { CheatCatalogManifest, UserCheatState } from '../types/cheats';
import bundledCatalog from '../assets/data/cheats_gta6.json';
import { getInitialCatalog, syncCatalogInBackground } from '../services/otaSync';
import {
  checkProStatus,
  getProPackage,
  hasProEntitlement,
  initPurchases,
  isExpoGo,
  purchaseProLifetime,
  restoreProPurchases,
} from '../services/purchases';

const USER_STATE_KEY = '@couchcodes:user_state_v1';

const DEFAULT_USER_STATE: UserCheatState = {
  unlockedCheatIds: ['gta6_money_250k', 'gta6_body_armor', 'gta6_cycle_weather'],
  favoriteCheatIds: ['gta6_money_250k'],
  selectedConsole: 'PS5',
  hideSecondaryConsole: false,
  speechRate: 0.85,
  isPro: false,
  hasSeenBriefing: false,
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [catalog, setCatalog] = useState<CheatCatalogManifest>(
    bundledCatalog as CheatCatalogManifest
  );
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

    (async () => {
      // 1. Load cached local state immediately (supports offline Pro access)
      let currentUser = DEFAULT_USER_STATE;
      const savedUserRaw = await AsyncStorage.getItem(USER_STATE_KEY);
      if (savedUserRaw) {
        currentUser = { ...DEFAULT_USER_STATE, ...JSON.parse(savedUserRaw) };
        if (mounted) setUserState(currentUser);
      }

      // 2. Initialize RevenueCat & verify entitlement
      await initPurchases();
      const [livePro, pkg] = await Promise.all([checkProStatus(), getProPackage()]);

      if (mounted) {
        if (pkg) setProPackage(pkg);
        if (livePro && !currentUser.isPro) {
          persistUser({ ...currentUser, isPro: true });
        }
      }

      // 3. Load offline catalog + check OTA JSON update
      const localCatalog = await getInitialCatalog();
      if (mounted) setCatalog(localCatalog);

      const updatedCatalog = await syncCatalogInBackground(localCatalog.dataRevision);
      if (mounted && updatedCatalog) {
        setCatalog(updatedCatalog);
      }
    })();

    // Listen for background entitlement updates (e.g., Ask-to-Buy approvals)
    if (!isExpoGo) {
      const listener = (info: any) => {
        if (hasProEntitlement(info)) {
          setUserState((prev) => {
            const next = { ...prev, isPro: true };
            AsyncStorage.setItem(USER_STATE_KEY, JSON.stringify(next)).catch(() => {});
            return next;
          });
        }
      };
      Purchases.addCustomerInfoUpdateListener(listener);
      return () => {
        mounted = false;
        Purchases.removeCustomerInfoUpdateListener(listener);
      };
    }

    return () => {
      mounted = false;
    };
  }, []);

  const toggleUnlocked = (id: string) => {
    Haptics.selectionAsync();
    const exists = userState.unlockedCheatIds.includes(id);
    const unlockedCheatIds = exists
      ? userState.unlockedCheatIds.filter((item) => item !== id)
      : [...userState.unlockedCheatIds, id];
    persistUser({ ...userState, unlockedCheatIds });
  };

  const toggleFavorite = (id: string) => {
    const exists = userState.favoriteCheatIds.includes(id);
    if (!exists && !userState.isPro && userState.favoriteCheatIds.length >= 2) {
      setProModalReason('Pin up to 6 favorites to your Chaos Bar with Pro.');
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