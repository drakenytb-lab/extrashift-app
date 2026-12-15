import React, { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../config/brand';
import { workerVerified } from '../data/homeCatalog';
import { workerSeesApplication } from '../lib/ownership';
import { LanguageButton } from '../components/LanguageButton';
import { AVAILABLE_CERTIFICATES } from '../data/seedShifts';
import { formatEuro, interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { PrimaryButton } from '../components/PrimaryButton';
import { WorkerAvatar } from '../components/WorkerAvatar';
import type { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/home/ScreenChrome';
import { theme } from '../theme/tokens';
import { showConfirm } from '../utils/alerts';
import { hapticSuccess } from '../utils/haptics';
import { pickLibraryImage } from '../utils/pickImage';

type ProfilePanel = 'personal' | 'documents' | 'payments';

function SettingRow({
  icon,
  label,
  value,
  onPress,
  last,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.settingRow, !last && styles.settingBorder]}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={18} color={theme.colors.primary} />
      </View>
      <Text style={styles.settingLabel} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text style={styles.settingValue} numberOfLines={1}>
          {value}
        </Text>
      ) : (
        <View style={styles.flex1} />
      )}
      <Ionicons name="chevron-forward" size={16} color="#A7A3B5" />
    </Pressable>
  );
}

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    state,
    t,
    setLanguage,
    updateProfile,
    toggleCertificate,
    toggleSpokenLanguage,
    logout,
    resetDemoData,
  } = useApp();

  const [langModalOpen, setLangModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [versionTaps, setVersionTaps] = useState(0);

  const [fullName, setFullName] = useState(state.profile.fullName);
  const [city, setCity] = useState(state.profile.city);
  const [phone, setPhone] = useState(state.profile.phone);
  const [email, setEmail] = useState(state.profile.email);
  const [iban, setIban] = useState(state.profile.iban);
  const [kvkNumber, setKvkNumber] = useState(state.profile.kvkNumber);
  const [btwNumber, setBtwNumber] = useState(state.profile.btwNumber);

  const unreadMessages = state.threads.reduce((acc, th) => acc + th.unreadCount, 0);
  const recorded = state.applications.filter(
    (item) =>
      workerSeesApplication(item, state.sessionEmail || state.profile.email) &&
      (item.status === 'paid' || item.status === 'approved')
  );
  const shiftsDone = recorded.length;
  const hoursWorked = recorded.reduce((acc, item) => acc + (item.workedMinutes ?? 0), 0) / 60;
  const earnedTotal = recorded.reduce(
    (acc, item) => acc + (item.grossEarnings ?? 0) + (item.travelCompensation ?? 0),
    0
  );
  const verified = workerVerified(state.profile);
  const nl = state.language === 'nl';

  const startEditing = () => {
    setFullName(state.profile.fullName);
    setCity(state.profile.city);
    setPhone(state.profile.phone);
    setEmail(state.profile.email);
    setIban(state.profile.iban);
    setKvkNumber(state.profile.kvkNumber);
    setBtwNumber(state.profile.btwNumber);
    setEditing(true);
  };

  const handleSave = () => {
    updateProfile({
      fullName: fullName.trim() || state.profile.fullName,
      city: city.trim() || state.profile.city,
      phone: phone.trim(),
      email: email.trim(),
      iban: iban.trim(),
      kvkNumber: kvkNumber.trim(),
      btwNumber: btwNumber.trim(),
    });
    setEditing(false);
  };

  const openLegal = (doc: 'terms' | 'privacy') => {
    navigation.navigate('Legal', { doc });
  };

  const handlePickAvatar = async () => {
    const uri = await pickLibraryImage(
      [1, 1],
      0.8,
      t.profile.photoPermissionTitle,
      t.profile.photoPermissionBody
    );
    if (uri) {
      hapticSuccess();
      updateProfile({ avatarUri: uri });
    }
  };

  const handleResetDemo = () => {
    showConfirm(
      t.profile.resetDemoConfirmTitle,
      t.profile.resetDemoConfirmBody,
      t.profile.resetConfirmBtn,
      t.common.cancel,
      () => resetDemoData(),
      true
    );
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.topHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>{t.market.accountTitle}</Text>
          <LanguageButton language={state.language === 'nl' ? 'nl' : 'en'} onPress={() => setLangModalOpen(true)} />
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 128 }} contentContainerStyle={styles.scroll}>
        {/* Inset 24px Rounded ExtraShift Gradient Profile Card */}
        <View style={styles.heroCard}>
          <View style={styles.profileRow}>
            <Pressable onPress={handlePickAvatar} style={styles.avatarTap}>
              <WorkerAvatar
                avatarUri={state.profile.avatarUri}
                size={66}
                borderRadius={22}
                borderWidth={2}
                borderColor={theme.colors.white}
                backgroundColor="rgba(255, 255, 255, 0.2)"
              />
              <View style={styles.camBadge}>
                <Ionicons name="camera" size={12} color={theme.colors.primaryDark} />
              </View>
            </Pressable>
            <View style={styles.profileMeta}>
              <Text style={styles.name}>
                {state.profile.fullName.trim() || state.profile.email}
              </Text>
              <Text style={styles.ratingInline}>
                {shiftsDone > 0 ? `${state.profile.rating.toFixed(1)} ★` : t.profile.noRating}
              </Text>
              <Text style={styles.cityLine}>
                {state.profile.city ? `${state.profile.city} • ` : ''}
                {state.profile.email}
              </Text>
              <View style={styles.badgeActionsRow}>
                {verified ? (
                  <View style={styles.verifiedPill}>
                    <Ionicons name="checkmark-circle" size={13} color={theme.colors.primary} />
                    <Text style={styles.verifiedText}>{t.profile.verifiedBadge}</Text>
                  </View>
                ) : null}
                <Pressable onPress={handlePickAvatar} hitSlop={6}>
                  <Text style={styles.photoLink}>
                    {state.profile.avatarUri ? t.profile.changePhoto : t.profile.addPhoto}
                  </Text>
                </Pressable>
                {state.profile.avatarUri ? (
                  <Pressable
                    onPress={() => updateProfile({ avatarUri: undefined })}
                    hitSlop={6}
                  >
                    <Text style={styles.photoRemoveLink}>{t.profile.removePhoto}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.metricsBar}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{shiftsDone}</Text>
              <Text style={styles.metricLabel}>Shifts done</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{hoursWorked.toFixed(1)}</Text>
              <Text style={styles.metricLabel}>Hours</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{formatEuro(earnedTotal)}</Text>
              <Text style={styles.metricLabel}>Earned</Text>
            </View>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>Account</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="person-outline"
              label={nl ? 'Persoonlijke gegevens' : 'Personal details'}
              value={state.profile.city || undefined}
              onPress={() => navigation.navigate('ProfilePage', { page: 'personal' })}
            />
            <SettingRow
              icon="image-outline"
              label={t.profile.coverPhoto}
              onPress={async () => {
                const uri = await pickLibraryImage([16, 9], 0.8, t.profile.photoPermissionTitle, t.profile.photoPermissionBody);
                if (uri) updateProfile({ coverUri: uri });
              }}
              last
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>{nl ? 'Documenten' : 'Documents'}</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="shield-checkmark-outline"
              label={nl ? 'Verificatie' : 'Verification'}
              value={verified ? (nl ? 'Klaar' : 'Done') : (nl ? 'Optioneel' : 'Optional')}
              onPress={() => navigation.navigate('JoinOnboarding', {})}
            />
            <SettingRow
              icon="ribbon-outline"
              label={t.profile.certificatesSection}
              value={String(state.profile.certificates.length)}
              onPress={() => navigation.navigate('ProfilePage', { page: 'certificates' })}
              last
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>Payments</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="card-outline"
              label={t.profile.iban}
              value={state.profile.ibanChange?.status === 'pending' ? (nl ? 'Verzoek' : 'Requested') : state.profile.iban || (nl ? 'Toevoegen' : 'Add')}
              onPress={() => navigation.navigate('ProfilePage', { page: 'iban' })}
              last
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>Support</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="mail-outline"
              label={t.profile.emailSupport}
              value={brandConfig.supportEmail}
              onPress={() => Linking.openURL(brandConfig.supportMailto).catch(() => {})}
            />
            <SettingRow
              icon="chatbubbles-outline"
              label="ES Support"
              value={unreadMessages > 0 ? String(unreadMessages) : undefined}
              onPress={() => navigation.navigate('Messages')}
            />
            <SettingRow
              icon="help-circle-outline"
              label="Help and FAQ"
              onPress={() => navigation.navigate('Faq')}
              last
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>Legal</Text>
          <View style={styles.groupCard}>
            <SettingRow icon="document-outline" label={t.market.terms} onPress={() => openLegal('terms')} />
            <SettingRow icon="lock-closed-outline" label={t.market.privacy} onPress={() => openLegal('privacy')} last />
          </View>
        </View>

        <PrimaryButton
          label={t.welcomeAuth.logoutBtn}
          variant="outline"
          icon="log-out-outline"
          onPress={logout}
        />

        {versionTaps >= 7 ? (
          <PrimaryButton
            label={t.profile.resetDemo}
            variant="danger"
            icon="refresh-outline"
            onPress={handleResetDemo}
          />
        ) : null}

        <Pressable onPress={() => setVersionTaps((count) => count + 1)}>
          <Text style={styles.versionNote}>{versionTaps >= 7 ? t.profile.versionNote : 'Version 1.0.0'}</Text>
        </Pressable>
      </ScrollView>

      <LanguagePickerModal
        visible={langModalOpen}
        activeLanguage={state.language}
        title={t.languageSelect.title}
        onSelect={(lang) => setLanguage(lang, true)}
        onClose={() => setLangModalOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  topHeader: {
    backgroundColor: 'transparent',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 10,
  },
  screenTitle: {
    fontSize: 30,
    fontFamily: 'Poppins_700Bold',
    color: theme.colors.ink,
    letterSpacing: -0.9,
  },
  scroll: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7D9FF',
    ...theme.shadow.floating,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatarTap: {
    position: 'relative',
  },
  camBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  badgeActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  photoLink: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  photoRemoveLink: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.onDarkSubtle,
  },
  profileMeta: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    lineHeight: 26,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#15131F',
    letterSpacing: -0.4,
  },
  ratingInline: {
    marginTop: 2,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#7C3AED',
  },
  cityLine: {
    fontSize: 13,
    color: '#5C5870',
    marginTop: 2,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#F3ECFF',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  verifiedText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: '#F6F1FF',
    borderRadius: 16,
    paddingVertical: 12,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDiv: {
    width: 1,
    backgroundColor: '#E7D9FF',
  },
  metricValue: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#5B21B6',
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#6B6880',
    marginTop: 2,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    ...theme.shadow.card,
  },
  cardPressed: {
    opacity: 0.92,
  },
  shortcutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  shortcutIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: theme.colors.secondarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutCopy: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  shortcutSub: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  unreadPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadPillText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    padding: 12,
  },
  verifyText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
    lineHeight: 18,
  },
  incompleteSub: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.inkSecondary,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginBottom: 12,
  },
  cardTitleNoMargin: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  editLink: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    padding: 12,
  },
  langFlag: {
    fontSize: 22,
  },
  langInfo: {
    flex: 1,
  },
  langName: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  langSub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  changePill: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  changePillText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.formSurface,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  modeText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  modeTextActive: {
    color: theme.colors.white,
  },
  infoGrid: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.mutedSurface,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
  },
  infoValue: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  editForm: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
    marginTop: 4,
  },
  input: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.ink,
  },
  editActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  certHint: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    marginTop: -6,
    marginBottom: 12,
  },
  certsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  certChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.formSurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  certChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  certText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  certTextActive: {
    color: theme.colors.white,
  },
  hqTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  hqAddress: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  supportButtons: {
    gap: 8,
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  supportText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  waRow: {
    backgroundColor: theme.colors.successBg,
  },
  waText: {
    color: theme.colors.success,
  },
  versionNote: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  group: {
    gap: 8,
  },
  groupLabel: {
    marginLeft: 4,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#6B6880',
    letterSpacing: 0.2,
  },
  groupCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  settingBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDF6',
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  settingValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#8A8799',
  },
  panel: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: '#F0EDF6',
  },
});
