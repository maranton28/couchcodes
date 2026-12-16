import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  Switch,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { LegalModal, LegalTab } from './LegalModal';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const SPEECH_RATES = [
  { label: 'Slow', value: 0.7 },
  { label: 'Normal', value: 0.85 },
  { label: 'Fast', value: 1.05 },
];

export const SettingsModal: React.FC<Props> = ({ visible, onClose }) => {
  const {
    userState,
    proPriceString,
    isPurchasing,
    setConsole,
    setHideSecondaryConsole,
    setSpeechRate,
    openProModal,
    restorePurchases,
  } = useApp();

  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.backdrop} edges={['top', 'bottom', 'left', 'right']}>
          <View style={styles.sheet}>
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>Settings</Text>
              <TouchableOpacity onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* 1. Controller & Display Preferences */}
              <Text style={styles.sectionLabel}>CONTROLLER PREFERENCES</Text>
              <View style={styles.card}>
                <Text style={styles.rowTitle}>Primary Console</Text>
                <Text style={styles.rowSub}>
                  Shown first on cheat cards and used for Couch Mode voice readout
                </Text>

                <View style={styles.segmentedRow}>
                  {(['PS5', 'XBOX'] as const).map((platform) => {
                    const active = userState.selectedConsole === platform;
                    return (
                      <TouchableOpacity
                        key={platform}
                        style={[
                          styles.segmentBtn,
                          active &&
                            (platform === 'PS5'
                              ? styles.segmentBtnPs5
                              : styles.segmentBtnXbox),
                        ]}
                        onPress={() => setConsole(platform)}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            active && styles.segmentTextActive,
                          ]}
                        >
                          {platform === 'PS5' ? 'PlayStation 5' : 'Xbox Series X|S'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.divider} />

                <View style={styles.switchRow}>
                  <View style={styles.switchTextCol}>
                    <Text style={styles.rowTitle}>Primary System Only</Text>
                    <Text style={styles.rowSub}>
                      Hide {userState.selectedConsole === 'PS5' ? 'Xbox' : 'PS5'} button sequences on cards
                    </Text>
                  </View>
                  <Switch
                    value={userState.hideSecondaryConsole}
                    onValueChange={setHideSecondaryConsole}
                    trackColor={{ false: '#334155', true: '#38BDF8' }}
                    thumbColor="#F8FAFC"
                  />
                </View>
              </View>

              {/* 2. Voice Readout Speed */}
              <Text style={styles.sectionLabel}>COUCH MODE VOICE SPEED</Text>
              <View style={styles.card}>
                <View style={styles.segmentedRow}>
                  {SPEECH_RATES.map((rate) => {
                    const active = Math.abs(userState.speechRate - rate.value) < 0.05;
                    return (
                      <TouchableOpacity
                        key={rate.label}
                        style={[styles.segmentBtn, active && styles.segmentBtnPs5]}
                        onPress={() => setSpeechRate(rate.value)}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            active && styles.segmentTextActive,
                          ]}
                        >
                          {rate.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 3. CouchCodes Pro & Restore */}
              <Text style={styles.sectionLabel}>COUCHCODES PRO</Text>
              <View style={styles.card}>
                {userState.isPro ? (
                  <View style={styles.proActiveRow}>
                    <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>Pro Unlocked Forever</Text>
                      <Text style={styles.rowSub}>
                        All codes, voice readout, and 6 Chaos Bar pins active
                      </Text>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.upgradeRow}
                    onPress={() => {
                      onClose();
                      openProModal('Unlock all codes, voice readout & 6 pinned favorites.');
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>
                        Upgrade to Pro — {proPriceString}
                      </Text>
                      <Text style={styles.rowSub}>One-time unlock, zero subscriptions</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#38BDF8" />
                  </TouchableOpacity>
                )}

                <View style={styles.divider} />

                <TouchableOpacity
                  style={styles.linkRow}
                  onPress={restorePurchases}
                  disabled={isPurchasing}
                >
                  <Text style={styles.linkText}>
                    {isPurchasing ? 'Checking Store...' : 'Restore Previous Purchase'}
                  </Text>
                  <Ionicons name="refresh" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              {/* 4. Legal & Unofficial Disclaimer */}
              <Text style={styles.sectionLabel}>LEGAL & ABOUT</Text>
              <View style={styles.card}>
                <TouchableOpacity
                  style={styles.linkRow}
                  onPress={() => setLegalTab('PRIVACY')}
                >
                  <Text style={styles.linkText}>Privacy Policy</Text>
                  <Ionicons name="chevron-forward" size={18} color="#64748B" />
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity
                  style={styles.linkRow}
                  onPress={() => setLegalTab('TERMS')}
                >
                  <Text style={styles.linkText}>Terms of Use</Text>
                  <Ionicons name="chevron-forward" size={18} color="#64748B" />
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity
                  style={styles.linkRow}
                  onPress={() => setLegalTab('DISCLAIMER')}
                >
                  <Text style={styles.linkText}>Unofficial App Disclaimer</Text>
                  <Ionicons name="chevron-forward" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              <Text style={styles.footerDisclaimer}>
                CouchCodes v1.0.0 • Unofficial player companion guide. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.
              </Text>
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

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.9)',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  sheet: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: '88%',
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 12,
  },
  sectionLabel: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  rowTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  rowSub: {
    color: '#94A3B8',
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  segmentBtnPs5: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  segmentBtnXbox: {
    backgroundColor: '#4ADE80',
    borderColor: '#4ADE80',
  },
  segmentText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  proActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  upgradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  linkText: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  footerDisclaimer: {
    color: '#64748B',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 18,
    paddingHorizontal: 8,
  },
});