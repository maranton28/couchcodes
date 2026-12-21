import React from 'react';
import { act, create, ReactTestInstance } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import Purchases from 'react-native-purchases';

import { AppProvider, useApp } from './AppContext';

jest.mock('../services/purchases', () => ({
  checkProStatus: jest.fn(() => Promise.resolve(false)),
  getProPackage: jest.fn(() => Promise.resolve(null)),
  hasProEntitlement: jest.fn((info: any) => Boolean(info?.entitlements?.active?.couchcodes_pro)),
  initPurchases: jest.fn(() => Promise.resolve()),
  isExpoGo: false,
  isPurchasesConfigured: jest.fn(() => false),
  purchaseProLifetime: jest.fn(() => Promise.resolve({ unlocked: false, cancelled: true })),
  restoreProPurchases: jest.fn(() => Promise.resolve({ unlocked: false })),
}));

jest.mock('react-native-purchases', () => {
  const listenerMocks = {
    addCustomerInfoUpdateListener: jest.fn(),
    removeCustomerInfoUpdateListener: jest.fn(),
  };
  return { __esModule: true, default: listenerMocks };
});

const renderContext = async (savedState: string | null = null) => {
  if (savedState !== null) {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(savedState);
  } else {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  }

  let latest: ReturnType<typeof useApp> | undefined;
  const Probe = () => {
    latest = useApp();
    return null;
  };

  let renderer: ReturnType<typeof create>;
  await act(async () => {
    renderer = create(
      <AppProvider>
        <Probe />
      </AppProvider>
    );
    await Promise.resolve();
  });

  return {
    get current() {
      if (!latest) throw new Error('App context was not rendered');
      return latest;
    },
    unmount: () => act(() => renderer.unmount()),
  };
};

describe('AppContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  it('loads saved state and merges it with defaults', async () => {
    const context = await renderContext(
      JSON.stringify({
        selectedConsole: 'XBOX',
        isPro: true,
        favoriteCheatIds: ['saved_favorite'],
        hasSeenBriefing: true,
      })
    );

    expect(context.current.userState.selectedConsole).toBe('XBOX');
    expect(context.current.userState.isPro).toBe(true);
    expect(context.current.userState.favoriteCheatIds).toEqual(['saved_favorite']);
    expect(context.current.userState.speechRate).toBe(0.85);
  });

  it('uses defaults when saved JSON is corrupted', async () => {
    const context = await renderContext('{not valid json');
    expect(context.current.userState.selectedConsole).toBe('PS5');
    expect(context.current.userState.speechRate).toBe(0.85);
  });

  it('restores partial saved state with defaults', async () => {
    const context = await renderContext(JSON.stringify({ selectedConsole: 'XBOX' }));
    expect(context.current.userState.selectedConsole).toBe('XBOX');
    expect(context.current.userState.favoriteCheatIds).toEqual([
      'gta6_money_250k',
    ]);
  });

  it('handles storage read failures', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('storage unavailable'));
    const context = await renderContext();
    expect(context.current.userState.selectedConsole).toBe('PS5');
  });

  it('toggles unlock state, persists it, and triggers haptics', async () => {
    const context = await renderContext();

    act(() => {
      context.current.toggleUnlocked('gta6_money_250k');
    });
    expect(context.current.userState.unlockedCheatIds).not.toContain('gta6_money_250k');
    expect(Haptics.selectionAsync).toHaveBeenCalled();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@couchcodes:user_state_v1',
      expect.stringContaining('"unlockedCheatIds"')
    );

    act(() => {
      context.current.toggleUnlocked('test_cheat');
    });
    expect(context.current.userState.unlockedCheatIds).toContain('test_cheat');
  });

  it('enforces the free favorite limit', async () => {
    const context = await renderContext(
      JSON.stringify({
        favoriteCheatIds: ['one', 'two'],
        isPro: false,
        hasSeenBriefing: true,
      })
    );

    act(() => {
      context.current.toggleFavorite('three');
    });
    expect(context.current.proModalReason).toBe(
      'Pin up to 6 favorites to your Chaos Bar with Pro.'
    );
  });

  it('enforces the six-favorite Pro limit', async () => {
    const context = await renderContext(
      JSON.stringify({
        favoriteCheatIds: ['one', 'two', 'three', 'four', 'five', 'six'],
        isPro: true,
        hasSeenBriefing: true,
      })
    );

    act(() => {
      context.current.toggleFavorite('seven');
    });
    expect(context.current.proModalReason).toBe(
      'Your Chaos Bar can hold up to 6 favorites.'
    );
  });

  it('updates console, display, speech, and briefing preferences', async () => {
    const context = await renderContext();

    act(() => {
      context.current.setConsole('XBOX');
    });
    act(() => {
      context.current.setHideSecondaryConsole(true);
    });
    act(() => {
      context.current.setSpeechRate(1.05);
    });
    act(() => {
      context.current.dismissBriefing();
    });

    expect(context.current.userState.selectedConsole).toBe('XBOX');
    expect(context.current.userState.hideSecondaryConsole).toBe(true);
    expect(context.current.userState.speechRate).toBe(1.05);
    expect(context.current.userState.hasSeenBriefing).toBe(true);
  });

  it('registers and removes the RevenueCat listener', async () => {
    const service = require('../services/purchases');
    (service.isPurchasesConfigured as jest.Mock).mockReturnValue(true);

    const context = await renderContext();
    expect(Purchases.addCustomerInfoUpdateListener).toHaveBeenCalled();

    context.unmount();
    expect(Purchases.removeCustomerInfoUpdateListener).toHaveBeenCalled();
  });

  it('grants Pro when the RevenueCat listener receives entitlement', async () => {
    const service = require('../services/purchases');
    (service.isPurchasesConfigured as jest.Mock).mockReturnValue(true);
    (service.hasProEntitlement as jest.Mock).mockImplementation(
      (info: any) => Boolean(info?.entitlements?.active?.couchcodes_pro)
    );

    let listener: ((info: any) => void) | undefined;
    (Purchases.addCustomerInfoUpdateListener as jest.Mock).mockImplementation(
      (callback: (info: any) => void) => {
        listener = callback;
      }
    );

    const context = await renderContext();
    act(() => {
      listener?.({
        entitlements: { active: { couchcodes_pro: {} } },
      });
    });

    expect(context.current.userState.isPro).toBe(true);
  });

  it('requests Store Review on the third unlock and saves the prompt flag', async () => {
    jest.useFakeTimers();
    const context = await renderContext();
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
      if (key.includes('review_requested')) return Promise.resolve(null);
      if (key.includes('review_action_count')) return Promise.resolve('2');
      return Promise.resolve(null);
    });
    (StoreReview.isAvailableAsync as jest.Mock).mockResolvedValue(true);

    act(() => {
      context.current.toggleUnlocked('third_unlock');
    });
    await act(async () => {
      for (let i = 0; i < 10; i += 1) {
        await Promise.resolve();
      }
    });
    await act(async () => {
      jest.advanceTimersByTime(600);
      for (let i = 0; i < 10; i += 1) {
        await Promise.resolve();
      }
    });

    expect(StoreReview.requestReview).toHaveBeenCalled();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@couchcodes:review_requested_v1',
      'true'
    );
    jest.useRealTimers();
  });

  it('does not request Store Review after it was already prompted', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
      if (key.includes('review_requested')) return Promise.resolve('true');
      return Promise.resolve(null);
    });

    const context = await renderContext();
    act(() => {
      context.current.toggleUnlocked('another_unlock');
    });
    await Promise.resolve();

    expect(StoreReview.isAvailableAsync).not.toHaveBeenCalled();
  });
});
