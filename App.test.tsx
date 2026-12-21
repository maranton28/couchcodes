import React from 'react';
import { act, create, ReactTestInstance } from 'react-test-renderer';
import { Switch, Text, TextInput, TouchableOpacity } from 'react-native';

import App, { filterCheats } from './App';

const mockAppContext = {
  catalog: {
    gameTitle: 'GTA VI',
    totalExpectedCheats: 61,
    cheats: [
      {
        id: 'cash',
        title: 'Cash Cheat',
        description: 'Adds money',
        category: 'PLAYER',
        status: 'CONFIRMED',
        sequence: ['UP'],
        unlockRequirement: { type: 'STORY_COMPLETE', summary: 'Finish story' },
        isFreeTier: true,
        updatedAt: '2026-12-17',
      },
      {
        id: 'vehicle',
        title: 'Vehicle Cheat',
        description: 'Spawns a car',
        category: 'VEHICLES',
        status: 'CONFIRMED',
        sequence: ['DOWN'],
        unlockRequirement: { type: 'STORY_COMPLETE', summary: 'Finish story' },
        isFreeTier: false,
        updatedAt: '2026-12-17',
      },
    ],
  },
  userState: {
    unlockedCheatIds: ['cash'],
    favoriteCheatIds: ['cash'],
    selectedConsole: 'PS5',
    hideSecondaryConsole: false,
    speechRate: 0.85,
    isPro: false,
    hasSeenBriefing: true,
  },
  proPriceString: '$1.99',
  toggleUnlocked: jest.fn(),
  toggleFavorite: jest.fn(),
  openProModal: jest.fn(),
};

jest.mock('./context/AppContext', () => ({
  AppProvider: ({ children }: { children: React.ReactNode }) => children,
  useApp: () => mockAppContext,
}));

jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ initialize: () => Promise.resolve() }),
}));
jest.mock('./components/CheatCard', () => ({
  CheatCard: ({ cheat }: any) => {
    const React = require('react');
    const { Text } = require('react-native');
    return React.createElement(Text, null, cheat.title);
  },
}));
jest.mock('./components/CouchModeModal', () => ({ CouchModeModal: () => null }));
jest.mock('./components/ProUpgradeModal', () => ({
  ProUpgradeModal: () => null,
  BriefingModal: () => null,
}));
jest.mock('./components/ProTipBanner', () => ({ ProTipBanner: () => null }));
jest.mock('./components/SettingsModal', () => ({ SettingsModal: () => null }));
jest.mock('./components/AdBanner', () => ({ AdBanner: () => null }));

const textValues = (root: ReactTestInstance) =>
  root.findAllByType(Text).map((node) => node.props.children);

describe('App', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders the catalog and unlocked count', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<App />);
    });
    const values = textValues(renderer!.root);
    expect(values).toContain('CouchCodes');
    expect(values).toContain('Cash Cheat');
  });

  it('filters cheats with search', () => {
    const cheats = filterCheats(
      mockAppContext.catalog.cheats as any,
      'vehicle',
      'ALL',
      false,
      ['cash']
    );
    expect(cheats.map((cheat) => cheat.title)).toEqual(['Vehicle Cheat']);
  });

  it('filters to usable unlocked cheats', () => {
    const cheats = filterCheats(
      mockAppContext.catalog.cheats as any,
      '',
      'ALL',
      true,
      ['cash']
    );
    expect(cheats.map((cheat) => cheat.title)).toEqual(['Cash Cheat']);
  });

  it('filters cheats by category', () => {
    const cheats = filterCheats(
      mockAppContext.catalog.cheats as any,
      '',
      'VEHICLES',
      false,
      ['cash']
    );
    expect(cheats.map((cheat) => cheat.title)).toEqual(['Vehicle Cheat']);
  });
});
