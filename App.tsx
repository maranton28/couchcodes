import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import mobileAds from 'react-native-google-mobile-ads';
import { AppProvider, useApp } from './context/AppContext';
import { CheatCategory, CheatEntry } from './types/cheats';
import { CheatCard } from './components/CheatCard';
import { CouchModeModal } from './components/CouchModeModal';
import { BriefingModal, ProUpgradeModal } from './components/ProUpgradeModal';
import { ProTipBanner } from './components/ProTipBanner';
import { SettingsModal } from './components/SettingsModal';
import { AdBanner } from './components/AdBanner'

const CATEGORIES: ('ALL' | CheatCategory)[] = [
  'ALL',
  'PLAYER',
  'ENVIRONMENT',
  'COMBAT',
  'VEHICLES',
  'FILTERS',
];

export const filterCheats = (
  cheats: CheatEntry[],
  search: string,
  selectedCategory: 'ALL' | CheatCategory,
  unlockedOnly: boolean,
  unlockedCheatIds: string[]
) =>
  cheats.filter((cheat) => {
    if (selectedCategory !== 'ALL' && cheat.category !== selectedCategory) return false;
    if (unlockedOnly && !unlockedCheatIds.includes(cheat.id)) return false;
    if (search.trim()) {
      const query = search.toLowerCase();
      return (
        cheat.title.toLowerCase().includes(query) ||
        cheat.description.toLowerCase().includes(query)
      );
    }
    return true;
  });

const MainScreen: React.FC = () => {
  const {
    catalog,
    userState,
    proPriceString,
    toggleUnlocked,
    toggleFavorite,
    openProModal,
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | CheatCategory>('ALL');
  const [unlockedOnly, setUnlockedOnly] = useState(false);
  const [activeCheat, setActiveCheat] = useState<CheatEntry | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const pinnedCheats = useMemo(
    () => catalog.cheats.filter((c) => userState.favoriteCheatIds.includes(c.id)),
    [catalog.cheats, userState.favoriteCheatIds]
  );

  const filteredCheats = useMemo(() => {
    return filterCheats(
      catalog.cheats,
      search,
      selectedCategory,
      unlockedOnly,
      userState.unlockedCheatIds
    );
  }, [catalog.cheats, selectedCategory, unlockedOnly, search, userState.unlockedCheatIds]);

  const handleCheatPress = (cheat: CheatEntry) => {
    if (!cheat.isFreeTier && !userState.isPro) {
      openProModal(
        `Unlock all ${cheat.category.toLowerCase()} cheats + Couch Mode audio for ${proPriceString}.`
      );
      return;
    }
    setActiveCheat(cheat);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appTitle}>CouchCodes</Text>
          <Text style={styles.appSub}>
            {catalog.gameTitle} • {userState.unlockedCheatIds.length}/
            {catalog.totalExpectedCheats} Unlocked • {userState.selectedConsole}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {!userState.isPro && (
            <TouchableOpacity
              style={styles.proPill}
              onPress={() =>
                openProModal('Unlock all 61 cheats & hands-free voice readout forever.')
              }
            >
              <Text style={styles.proPillText}>PRO {proPriceString}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => setSettingsVisible(true)}
            hitSlop={10}
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={22} color="#CBD5E1" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search + Usable Filter */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search codes (e.g. Armor, Cash, Pumper)..."
            placeholderTextColor="#64748B"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#64748B" />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.toggleBox}>
          <Text style={styles.toggleLabel}>Usable</Text>
          <Switch
            value={unlockedOnly}
            onValueChange={setUnlockedOnly}
            trackColor={{ false: '#334155', true: '#22C55E' }}
          />
        </View>
      </View>

      {/* Pinned Chaos Bar */}
      {pinnedCheats.length > 0 && (
        <View style={styles.chaosSection}>
          <Text style={styles.sectionLabel}>PINNED CHAOS BAR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {pinnedCheats.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.chaosChip}
                onPress={() => handleCheatPress(item)}
              >
                <Ionicons name="star" size={13} color="#FBBF24" />
                <Text style={styles.chaosChipText}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Category Pills */}
      <View style={{ height: 42, marginBottom: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catPill, active && styles.catPillActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Dynamic Pro Tip Banner */}
      <ProTipBanner selectedCategory={selectedCategory} />

      {/* Cheat List */}
      <FlatList
        data={filteredCheats}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: userState.isPro ? 40 : 16 }}
        renderItem={({ item }) => (
          <CheatCard
            cheat={item}
            isUnlocked={userState.unlockedCheatIds.includes(item.id)}
            isFavorite={userState.favoriteCheatIds.includes(item.id)}
            isProUser={userState.isPro}
            onPress={() => handleCheatPress(item)}
            onToggleUnlock={() => toggleUnlocked(item.id)}
            onToggleFavorite={() => toggleFavorite(item.id)}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No codes match your current filter.</Text>
        }
        ListFooterComponent={
          <Text style={styles.disclaimer}>
            Unofficial fan-made reference utility. Not affiliated with or endorsed by Rockstar
            Games or Take-Two Interactive.
          </Text>
        }
      />

      {/* Bottom Banner Ad (hidden automatically for Pro users) */}
      {!userState.isPro && (
        <View style={styles.adContainer}>
          <AdBanner />
        </View>
      )}

      <CouchModeModal cheat={activeCheat} onClose={() => setActiveCheat(null)} />
      <ProUpgradeModal />
      <BriefingModal />
      <SettingsModal visible={settingsVisible} onClose={() => setSettingsVisible(false)} />
    </SafeAreaView>
  );
};

export default function App() {
  useEffect(() => {
    mobileAds()
      .initialize()
      .catch((err) => console.warn('AdMob init failed:', err));
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainScreen />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '900',
  },
  appSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  proPill: {
    backgroundColor: '#38BDF8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  proPillText: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 12,
  },
  settingsBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 14,
  },
  toggleBox: {
    alignItems: 'center',
  },
  toggleLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
  },
  chaosSection: {
    marginBottom: 12,
  },
  sectionLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 6,
  },
  chaosChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderColor: '#FBBF2466',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  chaosChipText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  catPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    justifyContent: 'center',
  },
  catPillActive: {
    backgroundColor: '#38BDF8',
  },
  catText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  catTextActive: {
    color: '#0F172A',
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  disclaimer: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 16,
  },
  adContainer: {
    marginHorizontal: -16,
    paddingTop: 4,
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
});