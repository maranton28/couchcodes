import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { LegalModal, LegalTab } from './LegalModal';

export const ProUpgradeModal: React.FC = () => {
  const {
    proModalReason,
    proPriceString,
    isPurchasing,
    closeProModal,
    unlockPro,
    restorePurchases,
  } = useApp();

  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  return (
    <Modal
      visible={!!proModalReason}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeProModal}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.backdrop} edges={['top', 'bottom', 'left', 'right']}>
          <View style={styles.sheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={styles.scrollContent}
            >
              <View style={styles.headerRow}>
                <Text style={styles.badge}>ONE-TIME UPGRADE</Text>
                <TouchableOpacity
                  onPress={closeProModal}
                  hitSlop={10}
                  disabled={isPurchasing}
                >
                  <Ionicons name="close" size={24} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              <Text style={styles.title}>CouchCodes Pro — {proPriceString}</Text>
              <Text style={styles.subtitle}>{proModalReason}</Text>

              <View style={styles.perks}>
                {[
                  'All 61 GTA VI codes (Combat, Vehicles & Filters)',
                  'Hands-free Couch Mode Voice Readout',
                  'Up to 6 pinned favorites in your Chaos Bar',
                  'Zero subscriptions & zero ads forever',
                ].map((perk) => (
                  <View key={perk} style={styles.perkRow}>
                    <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                    <Text style={styles.perkText}>{perk}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.buyBtn, isPurchasing && { opacity: 0.7 }]}
                onPress={unlockPro}
                disabled={isPurchasing}
              >
                {isPurchasing ? (
                  <ActivityIndicator color="#0F172A" />
                ) : (
                  <Text style={styles.buyBtnText}>
                    Unlock Forever — {proPriceString}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={restorePurchases}
                style={styles.restoreBtn}
                disabled={isPurchasing}
              >
                <Text style={styles.restoreText}>Restore Purchase</Text>
              </TouchableOpacity>

              <View style={styles.legalLinksRow}>
                <TouchableOpacity onPress={() => setLegalTab('PRIVACY')} hitSlop={8}>
                  <Text style={styles.legalLinkText}>Privacy Policy</Text>
                </TouchableOpacity>
                <Text style={styles.legalDivider}>•</Text>
                <TouchableOpacity onPress={() => setLegalTab('TERMS')} hitSlop={8}>
                  <Text style={styles.legalLinkText}>Terms of Use</Text>
                </TouchableOpacity>
                <Text style={styles.legalDivider}>•</Text>
                <TouchableOpacity onPress={() => setLegalTab('DISCLAIMER')} hitSlop={8}>
                  <Text style={styles.legalLinkText}>Disclaimer</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>

          <LegalModal
            visible={legalTab !== null}
            initialTab={legalTab ?? 'PRIVACY'}
            onClose={() => setLegalTab(null)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

export const BriefingModal: React.FC = () => {
  const { userState, dismissBriefing } = useApp();

  return (
    <Modal
      visible={!userState.hasSeenBriefing}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismissBriefing}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.backdrop} edges={['top', 'bottom', 'left', 'right']}>
          <View style={styles.sheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={styles.scrollContent}
            >
              <Text style={styles.badge}>QUICK START</Text>
              <Text style={styles.title}>Controller Reference Guide</Text>
              <Text style={styles.subtitle}>
                Enter these D-pad sequences directly on your PS5 or Xbox controller while playing:
              </Text>

              <View style={styles.perks}>
                <Text style={styles.perkText}>
                  • Press D-Pad Up to open your in-game phone
                </Text>
                <Text style={styles.perkText}>
                  • Hold L1 + R1 (or LB + RB) before entering arrows
                </Text>
                <Text style={styles.perkText}>
                  • GTA VI cheats require beating the story & completing each challenge first
                </Text>
              </View>

              <TouchableOpacity style={styles.buyBtn} onPress={dismissBriefing}>
                <Text style={styles.buyBtnText}>Got It</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.85)',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  sheet: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 22,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 8,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
  },
  perks: {
    marginVertical: 16,
    gap: 10,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  perkText: {
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    flexShrink: 1,
  },
  buyBtn: {
    backgroundColor: '#38BDF8',
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buyBtnText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  restoreBtn: {
    marginTop: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  restoreText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  legalLinksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  legalLinkText: {
    color: '#64748B',
    fontSize: 11.5,
    textDecorationLine: 'underline',
  },
  legalDivider: {
    color: '#475569',
    fontSize: 11.5,
  },
});