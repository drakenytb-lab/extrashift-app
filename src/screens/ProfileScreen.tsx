import React, { useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../config/brand';
import { formatEuro } from '../i18n';
import { useApp } from '../state/AppContext';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { LanguageButton } from '../components/LanguageButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { WorkerAvatar } from '../components/WorkerAvatar';
import type { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/home/ScreenChrome';
import { theme } from '../theme/tokens';
import { showConfirm } from '../utils/alerts';
import { hapticSuccess } from '../utils/haptics';
import { pickLibraryImage, pickProfilePhoto } from '../utils/pickImage';
import { workerDisplayName } from '../i18n/shiftCopy';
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
    refreshRemote,
  } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      void refreshRemote();
    }, [refreshRemote])
  );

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
    (item) => item.status === 'paid' || item.status === 'approved' || item.status === 'submitted'
  );
  const shiftsDone = recorded.length;
  const hoursWorked = recorded.reduce((acc, item) => acc + (item.workedMinutes ?? 0), 0) / 60;
  const earnedTotal = recorded.reduce(
    (acc, item) => acc + (item.grossEarnings ?? 0) + (item.travelCompensation ?? 0),
    0
  );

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

  const openLegal = (page: 'terms' | 'privacy') => {
    navigation.navigate('Legal', { page });
  };

  const displayName = workerDisplayName(state.profile.fullName, state.profile.email || state.sessionEmail, state.language);
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

  const handlePickCover = async () => {
    const uri = await pickLibraryImage(
      [16, 9],
      0.85,
      state.language === 'nl' ? 'Toegang tot foto’s' : 'Photo access',
      state.language === 'nl'
        ? 'Sta foto’s toe om een omslagfoto te kiezen.'
        : 'Allow photos so you can set a cover photo.'
    );
    if (uri) {
      hapticSuccess();
      updateProfile({ coverUri: uri });
    }
  };

  const handlePickAvatar = async () => {
    const uri = await pickProfilePhoto({
      title: state.language === 'nl' ? 'Profielfoto' : 'Profile photo',
      library: state.language === 'nl' ? 'Kies uit foto’s' : 'Choose from library',
      camera: state.language === 'nl' ? 'Maak een foto' : 'Take a photo',
      cancel: state.language === 'nl' ? 'Annuleer' : 'Cancel',
      deniedTitle: state.language === 'nl' ? 'Toegang nodig' : 'Access needed',
      deniedBody: state.language === 'nl'
        ? 'Sta foto’s of de camera toe om een profielfoto te kiezen.'
        : 'Allow photos or the camera to set your profile photo.',
    });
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
      <SafeAreaView edges={['top']} style={[styles.topHeader, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
        <Text style={styles.screenTitle}>{t.market.accountTitle}</Text>
        <LanguageButton language={state.language === 'nl' ? 'nl' : 'en'} onPress={() => setLangModalOpen(true)} />
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: 220 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          void refreshRemote().finally(() => setRefreshing(false));
        }} tintColor="#7A2CF5" />}
      >
        <LinearGradient
          colors={['#FFFFFF', '#FFFFFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, styles.heroCardLight]}
        >
          <Pressable onPress={handlePickCover} style={styles.coverBanner}>
            {state.profile.coverUri ? (
              <Image source={{ uri: state.profile.coverUri }} style={styles.coverImage} resizeMode="cover" />
            ) : (
              <View style={styles.coverImage}>
                <LinearGradient colors={['#1E1145', '#4C1D95', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                <View style={styles.coverOrb} />
                <View style={styles.coverOrbSmall} />
                <View style={styles.coverBrandRow}>
                  <View style={styles.coverMark}>
                    <Text style={styles.coverMarkText}>ES</Text>
                  </View>
                  <View>
                    <Text style={styles.defaultCoverMark}>Extra Shift</Text>
                    <Text style={styles.coverTagline}>{state.language === 'nl' ? 'Werk wanneer jij wilt' : 'Work when you want'}</Text>
                  </View>
                </View>
              </View>
            )}
            <View style={styles.coverAction}>
              <Ionicons name="camera" size={14} color="#5B21B6" />
              <Text style={styles.coverActionText}>
                {state.profile.coverUri
                  ? (state.language === 'nl' ? 'Omslagfoto wijzigen' : 'Change cover photo')
                  : (state.language === 'nl' ? 'Omslagfoto toevoegen' : 'Add cover photo')}
              </Text>
            </View>
          </Pressable>
          <View style={styles.profileRow}>
            <Pressable onPress={handlePickAvatar} style={styles.avatarTap}>
              <WorkerAvatar
                avatarUri={state.profile.avatarUri}
                initials={initials}
                size={66}
                borderRadius={33}
                borderWidth={3}
                borderColor={theme.colors.white}
                backgroundColor="#EDE4FF"
              />
              <View style={styles.camBadge}>
                <Ionicons name="camera" size={12} color={theme.colors.primaryDark} />
              </View>
            </Pressable>
            <View style={styles.profileMeta}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, styles.nameDark]} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.ratingInline} numberOfLines={1}>
                  {state.profile.completedShiftsCount > 0 ? `${state.profile.rating.toFixed(1)} ★` : t.profile.noRating}
                </Text>
              </View>
              <Text style={[styles.cityLine, styles.cityLineDark]}>
                {state.profile.city ? `${state.profile.city} • ` : ''}
                {state.profile.email}
              </Text>
              <View style={styles.badgeActionsRow}>
                {state.profile.verificationStatus === 'verified' || (state.profile.idVerified && state.profile.verificationStatus !== 'pending' && state.profile.bsnLast4 && state.profile.rightToWorkNl) ? (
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

          <View style={[styles.metricsBar, styles.metricsBarLight]}>
            <View style={styles.metricItem}>
              <Text style={[styles.metricValue, styles.metricDark]}>{shiftsDone}</Text>
              <Text style={[styles.metricLabel, styles.metricLabelDark]}>{state.language === 'nl' ? 'Shifts gedaan' : 'Shifts done'}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{hoursWorked.toFixed(1)}</Text>
              <Text style={styles.metricLabel}>{state.language === 'nl' ? 'Uren' : 'Hours'}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{formatEuro(earnedTotal)}</Text>
              <Text style={styles.metricLabel}>{state.language === 'nl' ? 'Verdiend' : 'Earned'}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>{state.language === 'nl' ? 'Account' : 'Account'}</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="person-outline"
              label={state.language === 'nl' ? 'Persoonlijke gegevens' : 'Personal details'}
              value={state.profile.city || undefined}
              onPress={() => navigation.navigate('ProfilePage', { page: 'personal' })}
              last
            />
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupLabel}>{state.language === 'nl' ? 'Documenten' : 'Documents & ID'}</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="shield-checkmark-outline"
              label={state.language === 'nl' ? 'Verificatie' : 'Verification'}
              value={state.profile.verificationStatus === 'verified' || (state.profile.idVerified && state.profile.bsnLast4 && state.profile.rightToWorkNl && state.profile.verificationStatus !== 'pending')
                ? (state.language === 'nl' ? 'Geverifieerd' : 'Verified')
                : state.profile.verificationStatus === 'pending' || state.profile.verificationStatus === 'in_progress' || state.profile.verificationStatus === 'submitted'
                  ? (state.language === 'nl' ? 'In behandeling' : 'In progress')
                  : (state.language === 'nl' ? 'Vereist om te werken' : 'Required to work')}
              onPress={() => navigation.navigate('ProfilePage', { page: 'identity' })}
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
          <Text style={styles.groupLabel}>{state.language === 'nl' ? 'Betalingen' : 'Payments'}</Text>
          <View style={styles.groupCard}>
            <SettingRow
              icon="card-outline"
              label={t.profile.iban}
              value={state.profile.ibanPending ? (state.language === 'nl' ? 'In behandeling' : 'Pending') : (state.profile.iban || (state.language === 'nl' ? 'Toevoegen' : 'Add'))}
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
              label={brandConfig.supportEmail}
              onPress={() => Linking.openURL(`mailto:${brandConfig.supportEmail}`).catch(() => {})}
            />
            <SettingRow
              icon="chatbubbles-outline"
              label="ES Support"
              value={unreadMessages > 0 ? String(unreadMessages) : undefined}
              onPress={() => navigation.navigate('Messages')}
            />
            <SettingRow
              icon="help-circle-outline"
              label={state.language === 'nl' ? 'Hulp en FAQ' : 'Help and FAQ'}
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
    padding: 0,
    overflow: 'hidden',
    ...theme.shadow.floating,
  },
  coverBanner: {
    height: 118,
    backgroundColor: '#EDE4FF',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultCoverMark: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: 0.2,
  },
  coverOrb: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    right: -30,
    top: -40,
    backgroundColor: 'rgba(196,181,253,0.28)',
  },
  coverOrbSmall: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    left: 24,
    bottom: -28,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  coverBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coverMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  coverMarkText: { color: '#fff', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 13 },
  coverTagline: { color: 'rgba(255,255,255,0.78)', fontFamily: 'PlusJakartaSans_500Medium', fontSize: 11, marginTop: 1 },
  coverScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(21,19,31,0.08)',
  },
  coverAction: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  coverActionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    color: '#5B21B6',
  },
  heroCardLight: {
    borderWidth: 1,
    borderColor: '#E7D9FF',
  },
  nameDark: { color: '#15131F', flex: 1 },
  cityLineDark: { color: '#6B6880' },
  metricsBarLight: { backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E7D9FF', marginHorizontal: 20, marginBottom: 16 },
  metricDark: { color: '#5B21B6' },
  metricLabelDark: { color: '#6B6880' },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
    marginTop: 16,
    paddingHorizontal: 20,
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
    fontSize: 11,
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
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 21,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  ratingInline: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#F5C400',
  },
  cityLine: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.72)',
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
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingVertical: 12,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDiv: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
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
