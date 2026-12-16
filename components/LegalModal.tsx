import React from 'react';
import {
  Modal,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export type LegalTab = 'PRIVACY' | 'TERMS' | 'DISCLAIMER';

interface Props {
  visible: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalModal: React.FC<Props> = ({
  visible,
  initialTab = 'PRIVACY',
  onClose,
}) => {
  const [activeTab, setActiveTab] = React.useState<LegalTab>(initialTab);

  React.useEffect(() => {
    if (visible) {
      setActiveTab(initialTab);
    }
  }, [visible, initialTab]);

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
              <Text style={styles.headerTitle}>Legal & Privacy</Text>
              <TouchableOpacity onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.tabRow}>
              {(
                [
                  { key: 'PRIVACY', label: 'Privacy Policy' },
                  { key: 'TERMS', label: 'Terms of Use' },
                  { key: 'DISCLAIMER', label: 'Disclaimer' },
                ] as { key: LegalTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                    onPress={() => setActiveTab(tab.key)}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        isActive && styles.tabTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={true}
            >
              {activeTab === 'PRIVACY' && (
                <View style={styles.section}>
                  <Text style={styles.updated}>Effective Date: December 2026</Text>
                  <Text style={styles.heading}>1. Overview</Text>
                  <Text style={styles.body}>
                    CouchCodes ("we," "our," or "us") respects your privacy. We do not require account registration, and we do not collect your name, email address, phone number, or precise location.
                  </Text>

                  <Text style={styles.heading}>2. Data Processed & Third-Party Services</Text>
                  <Text style={styles.body}>
                    • Local Device Storage: Your favorite codes, unlocked checklist progress, console preference (PS5/Xbox), and voice readout speed are stored locally on your device.{'\n\n'}
                    • In-App Purchases (RevenueCat & App Stores): When you purchase or restore CouchCodes Pro, Apple App Store or Google Play Billing processes the payment. We use RevenueCat to validate receipts and manage your Pro entitlement using an anonymous app user identifier and purchase history. We never receive or store your credit card or banking details.
                  </Text>

                  <Text style={styles.heading}>3. No Ads or Data Selling</Text>
                  <Text style={styles.body}>
                    CouchCodes contains zero third-party advertising networks and does not sell, rent, or trade user data to third parties.
                  </Text>

                  <Text style={styles.heading}>4. Data Deletion & Contact</Text>
                  <Text style={styles.body}>
                    You can clear all locally stored preferences at any time by uninstalling the app or clearing app storage in your device settings. For privacy or support inquiries, contact: crunchtimeproductions.dev@gmail.com
                  </Text>
                </View>
              )}

              {activeTab === 'TERMS' && (
                <View style={styles.section}>
                  <Text style={styles.updated}>Effective Date: December 2026</Text>
                  <Text style={styles.heading}>1. Acceptance of Terms</Text>
                  <Text style={styles.body}>
                    By downloading or using CouchCodes, you agree to these Terms of Use. If you do not agree, do not use the application.
                  </Text>

                  <Text style={styles.heading}>2. License & Permitted Use</Text>
                  <Text style={styles.body}>
                    CouchCodes grants you a personal, non-exclusive, non-transferable, revocable license to use the app as a single-player controller reference guide. You may not reverse-engineer, redistribute, or resell the app or its curated data.
                  </Text>

                  <Text style={styles.heading}>3. One-Time Pro Unlock</Text>
                  <Text style={styles.body}>
                    CouchCodes Pro is a one-time, non-consumable in-app purchase billed through your Apple App Store or Google Play account. All billing, refunds, and receipt restorations are governed by the respective store's payment terms.
                  </Text>

                  <Text style={styles.heading}>4. Accuracy & Limitation of Liability</Text>
                  <Text style={styles.body}>
                    Game updates or patches by third-party publishers may alter in-game mechanics or code availability. CouchCodes is provided "as is" without warranties of any kind.
                  </Text>
                </View>
              )}

              {activeTab === 'DISCLAIMER' && (
                <View style={styles.section}>
                  <Text style={styles.heading}>Unofficial Companion App Notice</Text>
                  <Text style={styles.body}>
                    CouchCodes is an independent, unofficial player reference guide created for informational and entertainment purposes only.
                  </Text>

                  <Text style={styles.heading}>Trademark Attribution</Text>
                  <Text style={styles.body}>
                    CouchCodes is NOT affiliated with, endorsed, sponsored, or approved by Rockstar Games, Take-Two Interactive Software, Inc., Sony Interactive Entertainment, or Microsoft Corporation.{'\n\n'}
                    "Grand Theft Auto," "GTA," "GTA VI," "PlayStation," "PS5," and "Xbox" are registered trademarks of their respective owners. All controller button names and sequences are referenced strictly under nominative fair use to help players input standard single-player game commands.
                  </Text>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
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
    height: '82%',
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#38BDF8',
  },
  tabText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  section: {
    gap: 8,
  },
  updated: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  heading: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  body: {
    color: '#CBD5E1',
    fontSize: 13.5,
    lineHeight: 20,
  },
  doneBtn: {
    marginTop: 12,
    backgroundColor: '#334155',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
});