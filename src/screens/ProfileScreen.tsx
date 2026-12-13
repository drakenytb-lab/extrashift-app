import React, { useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../config/brand';
import { AVAILABLE_CERTIFICATES } from '../data/seedShifts';
import { getLanguageOption, interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { PrimaryButton } from '../components/PrimaryButton';
import { WorkerAvatar } from '../components/WorkerAvatar';
import type { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/home/ScreenChrome';
import { SupportMark } from '../components/home/SupportMark';
import { theme } from '../theme/tokens';
import { showConfirm } from '../utils/alerts';
import { hapticSuccess } from '../utils/haptics';
import { pickLibraryImage } from '../utils/pickImage';
import { workerCanApply } from '../utils/profileReady';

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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [versionTaps, setVersionTaps] = useState(0);

  const [fullName, setFullName] = useState(state.profile.fullName);
  const [city, setCity] = useState(state.profile.city);
  const [phone, setPhone] = useState(state.profile.phone);
  const [email, setEmail] = useState(state.profile.email);
  const [iban, setIban] = useState(state.profile.iban);
  const [kvkNumber, setKvkNumber] = useState(state.profile.kvkNumber);
  const [btwNumber, setBtwNumber] = useState(state.profile.btwNumber);

  const activeLang = getLanguageOption(state.language);
  const unreadMessages = state.threads.reduce((acc, th) => acc + th.unreadCount, 0);
  const docLast4 = state.profile.idDocumentLast4 || state.profile.bsnLast4 || '0000';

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

  const openLegal = (path: '/terms' | '/privacy') => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.assign(path);
      return;
    }
    Linking.openURL(`https://extrashifts.nl${path}`).catch(() => {});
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
        <Text style={styles.screenTitle}>{t.market.accountTitle}</Text>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 128 }} contentContainerStyle={styles.scroll}>
        {/* Inset 24px Rounded ExtraShift Gradient Profile Card */}
        <LinearGradient
          colors={['#FFFFFF', '#FFFFFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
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
              <Text style={styles.cityLine}>
                {state.profile.city ? `${state.profile.city} • ` : ''}
                {state.profile.email}
              </Text>
              <View style={styles.badgeActionsRow}>
                <View style={styles.verifiedPill}>
                  <Ionicons name="checkmark-circle" size={13} color={theme.colors.white} />
                  <Text style={styles.verifiedText}>{t.profile.verifiedBadge}</Text>
                </View>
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
              <Text style={styles.metricValue}>{state.profile.rating.toFixed(1)} ★</Text>
              <Text style={styles.metricLabel}>{t.profile.ratingLabel}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{state.profile.reliabilityScore}%</Text>
              <Text style={styles.metricLabel}>{t.profile.reliabilityLabel}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{state.profile.completedShiftsCount}</Text>
              <Text style={styles.metricLabel}>{t.profile.completedLabel}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Messages & Support Shortcut */}
        <Pressable
          onPress={() => navigation.navigate('Messages')}
          style={({ pressed }) => [styles.card, styles.shortcutCard, pressed && styles.cardPressed]}
        >
          <View style={styles.shortcutIcon}>
            <Ionicons name="chatbubbles-outline" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.shortcutCopy}>
            <Text style={styles.shortcutTitle}>{t.profile.messagesTitle}</Text>
            <Text style={styles.shortcutSub}>{t.profile.messagesSub}</Text>
          </View>
          {unreadMessages > 0 && (
            <View style={styles.unreadPill}>
              <Text style={styles.unreadPillText}>{unreadMessages}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color={theme.colors.inkMuted} />
        </Pressable>

        <Pressable onPress={() => setDetailsOpen((value) => !value)} style={styles.card}>
          <Text style={styles.cardTitle}>{detailsOpen ? 'Hide details' : 'Details'}</Text>
        </Pressable>
        {detailsOpen ? (
        <>
        {/* Verification & Progressive Profile Status */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.profile.verificationSection}</Text>
          <View style={styles.verifyRow}>
            <Ionicons
              name={state.profile.idVerified ? 'shield-checkmark' : 'shield-outline'}
              size={20}
              color={state.profile.idVerified ? theme.colors.success : theme.colors.primary}
            />
            <Text style={styles.verifyText}>
              {state.profile.idVerified
                ? interpolate(t.profile.idVerifiedLabel, { last4: docLast4 })
                : t.profile.idPendingLabel}
            </Text>
          </View>
          {!workerCanApply(state.profile) && (
            <Text style={styles.incompleteSub}>{t.profile.incompleteBody}</Text>
          )}
        </View>

        {/* Language Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.profile.languageSection}</Text>
          <Pressable onPress={() => setLangModalOpen(true)} style={styles.langRow}>
            <Text style={styles.langFlag}>{activeLang.flag}</Text>
            <View style={styles.langInfo}>
              <Text style={styles.langName}>{activeLang.nativeName}</Text>
              <Text style={styles.langSub}>{t.profile.currentLanguage}</Text>
            </View>
            <View style={styles.changePill}>
              <Text style={styles.changePillText}>{t.profile.changeLanguage}</Text>
            </View>
          </Pressable>
        </View>

        {/* Work Mode */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.profile.workModeSection}</Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => updateProfile({ workMode: 'flex' })}
              style={[
                styles.modeBtn,
                state.profile.workMode === 'flex' && styles.modeBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  state.profile.workMode === 'flex' && styles.modeTextActive,
                ]}
              >
                {t.onboarding.flexModeTitle}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => updateProfile({ workMode: 'direct' })}
              style={[
                styles.modeBtn,
                state.profile.workMode === 'direct' && styles.modeBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  state.profile.workMode === 'direct' && styles.modeTextActive,
                ]}
              >
                {t.onboarding.directModeTitle}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Personal & Bank Details */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitleNoMargin}>{t.profile.personalSection}</Text>
            {!editing && (
              <Pressable onPress={startEditing}>
                <Text style={styles.editLink}>{t.profile.editProfile}</Text>
              </Pressable>
            )}
          </View>

          {editing ? (
            <View style={styles.editForm}>
              <Text style={styles.fieldLabel}>{t.profile.name}</Text>
              <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.city}</Text>
              <TextInput value={city} onChangeText={setCity} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.phone}</Text>
              <TextInput value={phone} onChangeText={setPhone} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.email}</Text>
              <TextInput value={email} onChangeText={setEmail} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.iban}</Text>
              <TextInput value={iban} onChangeText={setIban} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.kvk}</Text>
              <TextInput value={kvkNumber} onChangeText={setKvkNumber} style={styles.input} />

              <Text style={styles.fieldLabel}>{t.profile.btw}</Text>
              <TextInput value={btwNumber} onChangeText={setBtwNumber} style={styles.input} />

              <View style={styles.editActions}>
                <PrimaryButton
                  label={t.common.cancel}
                  variant="outline"
                  compact
                  onPress={() => setEditing(false)}
                  style={styles.flex1}
                />
                <PrimaryButton
                  label={t.profile.saveChanges}
                  compact
                  onPress={handleSave}
                  style={styles.flex2}
                />
              </View>
            </View>
          ) : (
            <View style={styles.infoGrid}>
              {[
                { label: t.profile.phone, value: state.profile.phone || '—' },
                { label: t.profile.iban, value: state.profile.iban || '—' },
                { label: t.profile.kvk, value: state.profile.kvkNumber || '—' },
                { label: t.profile.btw, value: state.profile.btwNumber || '—' },
              ].map((row) => (
                <View key={row.label} style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{row.label}</Text>
                  <Text style={styles.infoValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.market.languagesSpoken}</Text>
          <Text style={styles.certHint}>{t.market.languagesHint}</Text>
          <View style={styles.certsWrap}>
            {['Dutch', 'English', 'Romanian', 'Hungarian', 'Polish', 'Arabic', 'Turkish', 'Spanish'].map(
              (language) => {
                const active = (state.profile.languagesSpoken ?? []).includes(language);
                return (
                  <Pressable
                    key={language}
                    onPress={() => toggleSpokenLanguage(language)}
                    style={[styles.certChip, active && styles.certChipActive]}
                  >
                    <Text style={[styles.certText, active && styles.certTextActive]}>{language}</Text>
                  </Pressable>
                );
              }
            )}
          </View>
        </View>

        {/* Certificates */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.profile.certificatesSection}</Text>
          <Text style={styles.certHint}>{t.profile.certificatesHint}</Text>
          <View style={styles.certsWrap}>
            {AVAILABLE_CERTIFICATES.map((cert) => {
              const active = state.profile.certificates.includes(cert);
              return (
                <Pressable
                  key={cert}
                  onPress={() => toggleCertificate(cert)}
                  style={[styles.certChip, active && styles.certChipActive]}
                >
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'add-circle-outline'}
                    size={15}
                    color={active ? theme.colors.white : theme.colors.primary}
                  />
                  <Text style={[styles.certText, active && styles.certTextActive]}>
                    {cert}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Work preferences</Text>
          <Pressable onPress={() => navigation.navigate('JoinOnboarding', {})} style={styles.supportRow}>
            <Text style={styles.supportText}>Documents · ID, BSN, contract</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              updateProfile({
                travelMode: state.profile.travelMode === 'bike' ? 'car' : state.profile.travelMode === 'car' ? 'walk' : 'bike',
              })
            }
            style={styles.supportRow}
          >
            <Text style={styles.supportText}>Travel mode · {state.profile.travelMode ?? 'bike'}</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              updateProfile({
                availabilityNote:
                  state.profile.availabilityNote === 'Evenings' ? 'Mornings' : 'Evenings',
              })
            }
            style={styles.supportRow}
          >
            <Text style={styles.supportText}>Availability · {state.profile.availabilityNote ?? 'Flexible'}</Text>
          </Pressable>
          <Pressable
            onPress={() => updateProfile({ notifyShifts: state.profile.notifyShifts === false })}
            style={styles.supportRow}
          >
            <Text style={styles.supportText}>
              Shift notifications · {state.profile.notifyShifts === false ? 'Off' : 'On'}
            </Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Faq')} style={styles.supportRow}>
            <Text style={styles.supportText}>Help and FAQ</Text>
          </Pressable>
        </View>
        </>
        ) : null}

        {/* Support */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.profile.supportSection}</Text>
          <Text style={styles.hqTitle}>{t.profile.hqTitle}</Text>
          <Text style={styles.hqAddress}>{t.profile.hqAddress}</Text>

          <View style={styles.supportButtons}>
            <Pressable
              onPress={() => Linking.openURL(brandConfig.supportTelUrl).catch(() => {})}
              style={styles.supportRow}
            >
              <Ionicons name="call-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.supportText}>{t.profile.callSupport}</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                Linking.openURL(`mailto:${brandConfig.supportEmail}`).catch(() => {})
              }
              style={styles.supportRow}
            >
              <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.supportText}>{t.profile.emailSupport}</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Messages')}
              style={styles.supportRow}
            >
              <SupportMark size={22} />
              <Text style={styles.supportText}>Extra Shift Support</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.supportButtons}>
          <Pressable onPress={() => openLegal('/terms')} style={styles.supportRow}>
            <Text style={styles.supportText}>{t.market.terms}</Text>
          </Pressable>
          <Pressable onPress={() => openLegal('/privacy')} style={styles.supportRow}>
            <Text style={styles.supportText}>{t.market.privacy}</Text>
          </Pressable>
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
    padding: 20,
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
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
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
    fontSize: 21,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.4,
  },
  cityLine: {
    fontSize: 13,
    color: theme.colors.inkMuted,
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
    backgroundColor: '#F4F6F8',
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
    color: theme.colors.ink,
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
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
});
