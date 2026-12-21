import React from 'react';
import { act, create, ReactTestInstance } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import * as Speech from 'expo-speech';

import { CheatCard } from './CheatCard';
import { ProTipBanner } from './ProTipBanner';
import { LegalModal } from './LegalModal';
import { SettingsModal } from './SettingsModal';
import { BriefingModal, ProUpgradeModal } from './ProUpgradeModal';
import { CouchModeModal } from './CouchModeModal';

const mockContext = {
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
  isPurchasing: false,
  proModalReason: 'Test Pro reason',
  closeProModal: jest.fn(),
  unlockPro: jest.fn(),
  restorePurchases: jest.fn(),
  setConsole: jest.fn(),
  setHideSecondaryConsole: jest.fn(),
  setSpeechRate: jest.fn(),
  openProModal: jest.fn(),
  toggleUnlocked: jest.fn(),
  dismissBriefing: jest.fn(),
};

jest.mock('../context/AppContext', () => ({
  useApp: () => mockContext,
}));
jest.mock('./AdBanner', () => ({ AdBanner: () => null }));

const mockCheat = {
  id: 'cash',
  title: 'Cash Cheat',
  description: 'Adds money',
  category: 'PLAYER',
  status: 'CONFIRMED',
  sequence: ['UP', 'RIGHT'],
  unlockRequirement: { type: 'STORY_COMPLETE', summary: 'Finish story' },
  isFreeTier: true,
  updatedAt: '2026-12-17',
} as any;

const textValues = (root: ReactTestInstance) =>
  root.findAllByType(Text).map((node) => node.props.children);

const pressNearestTouchable = (text: ReactTestInstance | undefined) => {
  let node: ReactTestInstance | null = text?.parent ?? null;
  while (node) {
    if (typeof node.props.onPress === 'function') {
      node.props.onPress();
      return;
    }
    node = node.parent;
  }
  throw new Error('No parent TouchableOpacity found');
};

describe('app components', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders CheatCard states and secondary console sequences', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <CheatCard
          cheat={mockCheat}
          isUnlocked
          isFavorite
          isProUser
          onPress={jest.fn()}
          onToggleUnlock={jest.fn()}
          onToggleFavorite={jest.fn()}
        />
      );
    });
    expect(textValues(renderer!.root)).toContain('Cash Cheat');
    expect(textValues(renderer!.root)).toContain('XBOX');
  });

  it('renders a Pro lock hint for locked paid cheats', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <CheatCard
          cheat={{ ...mockCheat, isFreeTier: false }}
          isUnlocked={false}
          isFavorite={false}
          isProUser={false}
          onPress={jest.fn()}
          onToggleUnlock={jest.fn()}
          onToggleFavorite={jest.fn()}
        />
      );
    });
    expect(textValues(renderer!.root).join(' ')).toContain('Tap to unlock');
  });

  it('dismisses ProTipBanner', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<ProTipBanner selectedCategory="PLAYER" />);
    });
    const buttons = renderer!.root.findAllByType(TouchableOpacity);
    act(() => buttons[0].props.onPress());
    expect(textValues(renderer!.root)).not.toContain('GTA VI Code Pattern');
  });

  it('switches LegalModal tabs', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <LegalModal visible initialTab="PRIVACY" onClose={jest.fn()} />
      );
    });
    expect(textValues(renderer!.root).join(' ')).toContain('Data Processed');

    const termsText = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Terms of Use'
    );
    act(() => pressNearestTouchable(termsText));
    expect(textValues(renderer!.root).join(' ')).toContain('Acceptance of Terms');
  });

  it('updates settings console and speech speed', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<SettingsModal visible onClose={jest.fn()} />);
    });
    const buttons = renderer!.root.findAllByType(TouchableOpacity);
    const xbox = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Xbox Series X|S'
    );
    act(() => pressNearestTouchable(xbox));
    expect(mockContext.setConsole).toHaveBeenCalledWith('XBOX');

    const fast = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Fast'
    );
    act(() => pressNearestTouchable(fast));
    expect(mockContext.setSpeechRate).toHaveBeenCalledWith(1.05);
  });

  it('opens purchase actions from ProUpgradeModal', () => {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<ProUpgradeModal />);
    });
    const buttons = renderer!.root.findAllByType(TouchableOpacity);
    act(() => buttons[1].props.onPress());
    expect(mockContext.unlockPro).toHaveBeenCalled();
    act(() => buttons[2].props.onPress());
    expect(mockContext.restorePurchases).toHaveBeenCalled();
  });

  it('dismisses the briefing', () => {
    mockContext.userState.hasSeenBriefing = false;
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<BriefingModal />);
    });
    const gotIt = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Got It'
    );
    act(() => pressNearestTouchable(gotIt));
    expect(mockContext.dismissBriefing).toHaveBeenCalled();
  });

  it('opens Couch Mode Pro prompt for non-Pro voice readout', () => {
    mockContext.userState.isPro = false;
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <CouchModeModal cheat={mockCheat} onClose={jest.fn()} />
      );
    });
    const readText = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Read Aloud (Couch Mode)'
    );
    act(() => pressNearestTouchable(readText));
    expect(mockContext.openProModal).toHaveBeenCalled();
  });

  it('starts Couch Mode speech and supports stop', () => {
    mockContext.userState.isPro = true;
    jest.useFakeTimers();
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <CouchModeModal cheat={mockCheat} onClose={jest.fn()} />
      );
    });
    const readText = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Read Aloud (Couch Mode)'
    );
    act(() => pressNearestTouchable(readText));
    expect(Speech.speak).toHaveBeenCalled();

    const stopText = renderer!.root.findAllByType(Text).find(
      (node) => node.props.children === 'Stop Readout'
    );
    act(() => pressNearestTouchable(stopText));
    expect(Speech.stop).toHaveBeenCalled();
    jest.useRealTimers();
  });
});
