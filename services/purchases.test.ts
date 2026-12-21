const mockPurchases = {
  configure: jest.fn(),
  setLogLevel: jest.fn(),
  getCustomerInfo: jest.fn(),
  getOfferings: jest.fn(),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
};

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: mockPurchases,
  LOG_LEVEL: { DEBUG: 'DEBUG' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {},
  ExecutionEnvironment: { StoreClient: 'storeClient' },
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

describe('purchase services', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('detects the active Pro entitlement', () => {
    const { hasProEntitlement } = require('./purchases');
    expect(
      hasProEntitlement({ entitlements: { active: { couchcodes_pro: {} } } })
    ).toBe(true);
    expect(hasProEntitlement({ entitlements: { active: {} } })).toBe(false);
  });

  it('checks cached/server Pro status', async () => {
    const purchases = mockPurchases;
    purchases.getCustomerInfo.mockResolvedValue({
      entitlements: { active: { couchcodes_pro: {} } },
    });

    const module = require('./purchases');
    await module.initPurchases();

    await expect(module.checkProStatus()).resolves.toBe(true);
  });

  it('uses the lifetime package and reports purchase entitlement', async () => {
    mockPurchases.getOfferings.mockResolvedValue({
      current: {
        lifetime: { product: { priceString: '$1.99' } },
        availablePackages: [],
      },
    });

    const module = require('./purchases');
    await module.initPurchases();
    await expect(module.getProPackage()).resolves.toMatchObject({
      product: { priceString: '$1.99' },
    });

    mockPurchases.purchasePackage.mockResolvedValue({
      customerInfo: { entitlements: { active: { couchcodes_pro: {} } } },
    });
    await expect(
      module.purchaseProLifetime({ product: { priceString: '$1.99' } })
    ).resolves.toEqual({ unlocked: true });
  });

  it('restores purchases and returns store errors', async () => {
    mockPurchases.restorePurchases.mockResolvedValue({
      entitlements: { active: {} },
    });

    const module = require('./purchases');
    await module.initPurchases();
    await expect(module.restoreProPurchases()).resolves.toEqual({ unlocked: false });

    mockPurchases.restorePurchases.mockRejectedValue(new Error('Store unavailable'));
    await expect(module.restoreProPurchases()).resolves.toEqual({
      unlocked: false,
      error: 'Store unavailable',
    });
  });

  it('reports a cancelled purchase', async () => {
    mockPurchases.purchasePackage.mockRejectedValue({ userCancelled: true });
    const module = require('./purchases');
    await module.initPurchases();

    await expect(
      module.purchaseProLifetime({ product: { priceString: '$1.99' } })
    ).resolves.toEqual({ unlocked: false, cancelled: true });
  });

  it('reports purchase store errors', async () => {
    mockPurchases.purchasePackage.mockRejectedValue(new Error('Billing unavailable'));
    const module = require('./purchases');
    await module.initPurchases();

    await expect(
      module.purchaseProLifetime({ product: { priceString: '$1.99' } })
    ).resolves.toEqual({ unlocked: false, error: 'Billing unavailable' });
  });

  it('reports when no offering package is available', async () => {
    mockPurchases.getOfferings.mockResolvedValue({
      current: { lifetime: null, availablePackages: [] },
    });
    const module = require('./purchases');
    await module.initPurchases();

    await expect(module.getProPackage()).resolves.toBeNull();
  });
});
