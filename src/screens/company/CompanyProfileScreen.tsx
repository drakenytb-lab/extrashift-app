import React, { useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../../config/brand';
import { getCompanyLogo } from '../../data/companyLogos';
import { SHIFT_PHOTOS } from '../../data/shiftPhotos';
import { formatEuro, getLanguageOption } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { CompanyLogo } from '../../components/CompanyLogo';
import { LanguagePickerModal } from '../../components/LanguagePickerModal';
import { PrimaryButton } from '../../components/PrimaryButton';
import { theme } from '../../theme/tokens';
import { showConfirm } from '../../utils/alerts';
import { hapticSuccess } from '../../utils/haptics';
import { pickLibraryImage } from '../../utils/pickImage';

const SAMPLE_INVOICES = [
  { id: 'ES-2026-W49', period: 'W49 · Dec', amount: 3840.5 },
  { id: 'ES-2026-W48', period: 'W48 · Nov', amount: 4120.0 },
  { id: 'ES-2026-W47', period: 'W47 · Nov', amount: 3695.75 },
];

export const CompanyProfileScreen: React.FC = () => {
  const {
    state,
    t,
    setLanguage,
    updateCompanyCoverPhoto,
    updateCompanyProfile,
    logout,
    resetDemoData,
  } = useApp();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [name, setName] = useState(state.companyProfile.companyName);
  const [city, setCity] = useState(state.companyProfile.city);
  const [kvk, setKvk] = useState(state.companyProfile.kvkNumber);

  const activeLang = getLanguageOption(state.language);

  const handlePickCover = async () => {
    const uri = await pickLibraryImage(
      [16, 9],
      0.85,
      t.profile.photoPermissionTitle,
      t.profile.photoPermissionBody
    );
    if (uri) {
      hapticSuccess();
      updateCompanyCoverPhoto(uri);
    }
  };

  const hasBrandLogo = getCompanyLogo(state.companyProfile.companyName) !== null;
  const coverSource = state.companyProfile.coverPhotoUri
    ? { uri: state.companyProfile.coverPhotoUri }
    : SHIFT_PHOTOS.parcel_warehouse;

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
      <SafeAreaView edges={['top']} style={styles.topHeader}>
        <Text style={styles.screenTitle}>{t.companyProfile.title}</Text>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <LinearGradient
          colors={theme.gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.profileRow}>
            <CompanyLogo
              name={state.companyProfile.companyName}
              initials={state.companyProfile.initials}
              logoUri={state.companyProfile.logoUri}
              color={theme.colors.primary}
              size={60}
              borderRadius={18}
              borderWidth={2}
              borderColor={theme.colors.white}
            />
            <View style={styles.profileMeta}>
              <Text style={styles.name}>{state.companyProfile.companyName}</Text>
              <Text style={styles.cityLine}>
                {state.companyProfile.address} • KvK {state.companyProfile.kvkNumber}
              </Text>
              <View style={styles.verifiedPill}>
                <Ionicons name="shield-checkmark" size={13} color={theme.colors.white} />
                <Text style={styles.verifiedText}>{t.companyProfile.verifiedEmployer}</Text>
              </View>
            </View>
          </View>

          <View style={styles.metricsBar}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {formatEuro(state.companyProfile.monthlySpend)}
              </Text>
              <Text style={styles.metricLabel}>{t.companyProfile.monthlySpend}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {state.companyProfile.hoursFilled}
                {t.common.hourShort}
              </Text>
              <Text style={styles.metricLabel}>{t.companyProfile.hoursFilled}</Text>
            </View>
            <View style={styles.metricDiv} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {formatEuro(state.companyProfile.avgHourlyRate)}
              </Text>
              <Text style={styles.metricLabel}>{t.companyProfile.avgRate}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.companyProfile.title}</Text>
          <TextInput value={name} onChangeText={setName} style={styles.editInput} />
          <TextInput value={city} onChangeText={setCity} style={styles.editInput} />
          <TextInput
            value={kvk}
            onChangeText={setKvk}
            placeholder={t.market.kvkOptional}
            placeholderTextColor={theme.colors.inkMuted}
            style={styles.editInput}
          />
          <View style={styles.coverActions}>
            <PrimaryButton
              label={t.common.save}
              compact
              onPress={() => {
                updateCompanyProfile({
                  companyName: name.trim() || state.companyProfile.companyName,
                  city: city.trim() || state.companyProfile.city,
                  address: city.trim() || state.companyProfile.address,
                  kvkNumber: kvk.trim(),
                });
                hapticSuccess();
              }}
              style={styles.coverUploadBtn}
            />
            <PrimaryButton
              label="Logo"
              variant="outline"
              compact
              onPress={async () => {
                const uri = await pickLibraryImage(
                  [1, 1],
                  0.8,
                  t.profile.photoPermissionTitle,
                  t.profile.photoPermissionBody
                );
                if (uri) {
                  updateCompanyProfile({ logoUri: uri });
                  hapticSuccess();
                }
              }}
            />
          </View>
        </View>

        {/* Company Branded Shift Cover Banner */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.companyProfile.coverSection}</Text>
          <Text style={styles.coverSubtitle}>{t.companyProfile.coverSubtitle}</Text>

          <View style={styles.coverPreviewBox}>
            <Image source={coverSource} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <LinearGradient
              colors={['transparent', 'rgba(17,24,39,0.34)']}
              locations={[0.5, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.coverOverlay}>
              <View style={styles.coverRibbon}>
                <CompanyLogo
                  name={state.companyProfile.companyName}
                  initials={state.companyProfile.initials}
                  color={theme.colors.primary}
                  size={28}
                  borderRadius={8}
                  borderWidth={0}
                />
                <Text style={styles.coverCompanyText} numberOfLines={1}>
                  {state.companyProfile.companyName}
                </Text>
                {hasBrandLogo ? (
                  <Ionicons name="checkmark-circle" size={14} color={theme.colors.primary} />
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.coverActions}>
            <PrimaryButton
              label={t.companyProfile.uploadCoverBtn}
              icon="image-outline"
              compact
              onPress={handlePickCover}
              style={styles.coverUploadBtn}
            />
            {state.companyProfile.coverPhotoUri ? (
              <PrimaryButton
                label={t.companyProfile.resetCoverBtn}
                variant="outline"
                compact
                onPress={() => updateCompanyCoverPhoto(undefined)}
                style={styles.coverResetBtn}
              />
            ) : null}
          </View>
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

        {/* Billing & Recent Invoices */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.companyProfile.billingSection}</Text>
          <Text style={styles.subTitle}>{t.companyProfile.recentInvoices}</Text>
          <View style={styles.invoiceList}>
            {SAMPLE_INVOICES.map((inv) => (
              <View key={inv.id} style={styles.invoiceRow}>
                <View>
                  <Text style={styles.invoiceId}>{inv.id}</Text>
                  <Text style={styles.invoicePeriod}>{inv.period}</Text>
                </View>
                <View style={styles.invoiceRight}>
                  <Text style={styles.invoiceAmount}>{formatEuro(inv.amount)}</Text>
                  <Text style={styles.invoiceStatus}>{t.companyProfile.paidStatus}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Account Support */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.companyProfile.accountManager}</Text>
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
              onPress={() => Linking.openURL(brandConfig.supportMailto).catch(() => {})}
              style={styles.supportRow}
            >
              <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.supportText}>{t.profile.emailSupport}</Text>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL(brandConfig.supportWhatsAppUrl).catch(() => {})}
              style={[styles.supportRow, styles.waRow]}
            >
              <Ionicons name="logo-whatsapp" size={18} color={theme.colors.success} />
              <Text style={[styles.supportText, styles.waText]}>
                {t.profile.whatsappSupport}
              </Text>
            </Pressable>
          </View>
        </View>

        <PrimaryButton
          label={t.welcomeAuth.logoutBtn}
          variant="outline"
          icon="log-out-outline"
          onPress={logout}
        />

        <PrimaryButton
          label={t.profile.resetDemo}
          variant="danger"
          icon="refresh-outline"
          onPress={handleResetDemo}
        />

        <Text style={styles.versionNote}>{t.profile.versionNote}</Text>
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
    backgroundColor: theme.colors.background,
  },
  topHeader: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  screenTitle: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.6,
  },
  scroll: {
    padding: 16,
    paddingBottom: 130,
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
  profileMeta: {
    flex: 1,
  },
  name: {
    fontSize: 19,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  cityLine: {
    fontSize: 12,
    color: theme.colors.onDarkSubtle,
    marginTop: 2,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 6,
  },
  verifiedText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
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
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.onDarkSubtle,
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
  editInput: {
    marginTop: 8,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginBottom: 10,
  },
  subTitle: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
    marginBottom: 8,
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
  invoiceList: {
    gap: 8,
  },
  invoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.mutedSurface,
  },
  invoiceId: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  invoicePeriod: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  invoiceRight: {
    alignItems: 'flex-end',
  },
  invoiceAmount: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  invoiceStatus: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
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
  coverSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.inkSecondary,
    marginBottom: 10,
  },
  coverPreviewBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: theme.colors.mutedSurface,
    marginBottom: 12,
  },
  coverOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    padding: 12,
    justifyContent: 'flex-end',
  },
  coverRibbon: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: '88%',
    ...theme.shadow.soft,
  },
  coverCompanyText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    flexShrink: 1,
  },
  coverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  coverUploadBtn: {
    flex: 1.3,
  },
  coverResetBtn: {
    flex: 1,
  },
  versionNote: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});
