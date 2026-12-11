import React, { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../../config/brand';
import {
  EMPLOYER_SUBSCRIPTION_FROM_EUR,
  EMPLOYER_SUBSCRIPTION_TO_EUR,
} from '../../config/pricing';
import { DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE } from '../../config/wage';
import { toLocalISODate } from '../../data/seedShifts';
import { initialsFromName } from '../../lib/companyMark';
import { companyOwnsShift } from '../../lib/ownership';
import { formatEuro, formatShortDate, interpolate } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { CompanyLogo } from '../../components/CompanyLogo';
import { LiveMark } from '../../components/LiveMark';
import { EmptyState } from '../../components/EmptyState';
import { ExtraShiftLogo } from '../../components/ExtraShiftLogo';
import { LanguageButton } from '../../components/LanguageButton';
import { LanguagePickerModal } from '../../components/LanguagePickerModal';
import { SECTOR_ICONS } from '../../components/SectorChips';
import type { CompanyTabParamList, RootStackParamList } from '../../navigation/types';
import { theme } from '../../theme/tokens';
import { showAlert } from '../../utils/alerts';
import { hapticSelection } from '../../utils/haptics';

export const CompanyDashboardScreen: React.FC = () => {
  const tabNav = useNavigation<BottomTabNavigationProp<CompanyTabParamList>>();
  const stackNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, t, setLanguage, raiseLivePay, setShiftUrgent } = useApp();
  const [payDrafts, setPayDrafts] = useState<Record<string, string>>({});
  const [langVisible, setLangVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const todayISO = toLocalISODate(new Date());

  const companyShifts = useMemo(
    () =>
      state.shifts.filter((s) => companyOwnsShift(s, state) && s.dateISO >= todayISO),
    [state.shifts, state.sessionEmail, state.localAccounts, todayISO]
  );

  const stats = useMemo(() => {
    const ownedApplicants = state.companyApplicants.filter((applicant) => {
      const shift = state.shifts.find((item) => item.id === applicant.shiftId);
      return shift ? companyOwnsShift(shift, state) : false;
    });
    const pendingCount = ownedApplicants.filter((a) => a.status === 'pending').length;
    const hoursCount = ownedApplicants.filter((a) => a.status === 'hours_submitted').length;

    const totalSpots = companyShifts.reduce((acc, s) => acc + s.spotsTotal, 0);
    const filledSpots = companyShifts.reduce(
      (acc, s) => acc + Math.max(0, s.spotsTotal - s.spotsLeft),
      0
    );
    const fillRate = totalSpots > 0 ? Math.round((filledSpots / totalSpots) * 100) : 100;

    return {
      openCount: companyShifts.length,
      fillRate,
      pendingCount,
      hoursCount,
    };
  }, [companyShifts, state.companyApplicants, state.shifts, state.sessionEmail, state.localAccounts]);

  const feeFormatted = formatEuro(brandConfig.platformFeePerHour);
  const estMonthlyFee = Number(
    (state.companyProfile.hoursFilled * brandConfig.platformFeePerHour).toFixed(2)
  );

  return (
    <View style={styles.root}>
      {/* Clean White Header */}
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.topBar}>
          <ExtraShiftLogo
            variant="light"
            size="sm"
            onPress={() => {
              hapticSelection();
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
          />
          <LanguageButton
            language={state.language}
            label={t.common.languageBtnLabel}
            onPress={() => setLangVisible(true)}
          />
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 500);
            }}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Inset 24px ExtraShift Brand Gradient KPI Hero Card */}
        <LinearGradient
          colors={theme.gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.kpiHero}
        >
          <View style={styles.companyHeaderRow}>
            <CompanyLogo
              name={state.companyProfile.companyName}
              initials={initialsFromName(state.companyProfile.companyName)}
              logoUri={state.companyProfile.logoUri}
              color={theme.colors.primary}
              size={48}
              borderRadius={14}
              borderWidth={1.5}
              borderColor="rgba(255, 255, 255, 0.45)"
            />
            <View style={styles.companyMeta}>
              <Text style={styles.companyName}>{state.companyProfile.companyName}</Text>
              <Text style={styles.companySub} numberOfLines={1}>
                {state.companyProfile.city} • {state.companyProfile.rating.toFixed(1)} ★ •{' '}
                {t.companyDashboard.directPayEnabled}
              </Text>
            </View>
          </View>

          <Text style={styles.portalTitle}>{t.companyDashboard.title}</Text>
          <Text style={styles.portalSub}>{t.companyDashboard.subtitle}</Text>

          <View style={styles.kpiGrid}>
            <View style={styles.kpiCell}>
              <Text style={styles.kpiValue}>{stats.openCount}</Text>
              <Text style={styles.kpiLabel}>{t.companyDashboard.openShifts}</Text>
            </View>
            <View style={styles.kpiCell}>
              <Text style={styles.kpiValue}>{stats.fillRate}%</Text>
              <Text style={styles.kpiLabel}>{t.companyDashboard.fillRate}</Text>
            </View>
            <Pressable
              onPress={() => tabNav.navigate('CompanyApplicants')}
              style={styles.kpiCell}
            >
              <Text style={[styles.kpiValue, styles.kpiHighlight]}>{stats.pendingCount}</Text>
              <Text style={styles.kpiLabel}>{t.companyDashboard.pendingApplicants}</Text>
            </Pressable>
            <Pressable
              onPress={() => tabNav.navigate('CompanyApplicants')}
              style={styles.kpiCell}
            >
              <Text style={[styles.kpiValue, styles.kpiHighlight]}>{stats.hoursCount}</Text>
              <Text style={styles.kpiLabel}>{t.companyDashboard.hoursToApprove}</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => tabNav.navigate('PostShift')}
            style={({ pressed }) => [styles.postWhiteBtn, pressed && styles.postWhiteBtnPressed]}
          >
            <Ionicons name="add-circle-outline" size={19} color={theme.colors.primary} />
            <Text style={styles.postWhiteBtnText}>{t.companyDashboard.postShiftCta}</Text>
          </Pressable>
        </LinearGradient>

        {/* Prominent ExtraShift Platform Fee (€4,90/hr) Transparency Card */}
        <View style={styles.feeCard}>
          <View style={styles.feeTopRow}>
            <View style={styles.feeBadge}>
              <Ionicons name="receipt-outline" size={15} color={theme.colors.primary} />
              <Text style={styles.feeBadgeText}>{t.companyDashboard.feeBannerTitle}</Text>
            </View>
            <Text style={styles.feeRateLarge}>
              {interpolate(t.companyDashboard.feeBannerRate, { fee: feeFormatted })}
            </Text>
          </View>
          <Text style={styles.feeDesc}>{t.companyDashboard.feeBannerDesc}</Text>
          <Text style={styles.feeDesc}>
            {interpolate(t.market.subscriptionNote, {
              from: EMPLOYER_SUBSCRIPTION_FROM_EUR,
              to: EMPLOYER_SUBSCRIPTION_TO_EUR,
            })}
          </Text>
          <View style={styles.feeEstRow}>
            <Text style={styles.feeEstText}>
              {interpolate(t.companyDashboard.feeMonthlyEst, {
                hours: state.companyProfile.hoursFilled,
                total: formatEuro(estMonthlyFee),
              })}
            </Text>
          </View>
        </View>

        {/* Active Listings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.companyDashboard.activeListings}</Text>

          {companyShifts.length === 0 ? (
            <EmptyState
              icon="briefcase-outline"
              title={t.companyDashboard.activeListings}
              body={t.companyDashboard.noListings}
              actionLabel={t.companyDashboard.postShiftCta}
              onAction={() => tabNav.navigate('PostShift')}
            />
          ) : (
            companyShifts.map((shift) => {
              const filled = Math.max(0, shift.spotsTotal - shift.spotsLeft);
              const pct =
                shift.spotsTotal > 0
                  ? Math.min(100, Math.round((filled / shift.spotsTotal) * 100))
                  : 100;
              const newAppsForShift = state.companyApplicants.filter(
                (a) => a.shiftId === shift.id && a.status === 'pending'
              ).length;
              const draftPay = payDrafts[shift.id] ?? shift.hourlyRate.toFixed(2);
              const hoursWaiting = state.companyApplicants.some(
                (a) => a.shiftId === shift.id && a.status === 'hours_submitted'
              );
              const planStatus =
                shift.spotsLeft <= 0
                  ? 'filled'
                  : newAppsForShift > 0 || hoursWaiting
                    ? 'action'
                    : filled === 0
                      ? 'empty'
                      : 'open';
              const planColor =
                planStatus === 'filled'
                  ? theme.colors.success
                  : planStatus === 'action'
                    ? theme.colors.warning
                    : planStatus === 'empty'
                      ? theme.colors.danger
                      : theme.colors.primary;
              const planLabel =
                planStatus === 'filled'
                  ? t.companyDashboard.statusFilled
                  : planStatus === 'action'
                    ? t.companyDashboard.statusAction
                    : planStatus === 'empty'
                      ? t.companyDashboard.statusEmpty
                      : t.companyDashboard.statusOpen;

              return (
                <View key={shift.id} style={styles.shiftCard}>
                  <View style={styles.shiftCardTop}>
                    <View style={styles.sectorBadge}>
                      <Ionicons
                        name={SECTOR_ICONS[shift.sector]}
                        size={14}
                        color={theme.colors.primary}
                      />
                      <Text style={styles.sectorText}>{t.sectors[shift.sector]}</Text>
                    </View>

                    <View style={[styles.planPill, { backgroundColor: planColor }]}>
                      <Text style={styles.planPillText}>{planLabel}</Text>
                    </View>
                  </View>

                  <View style={styles.shiftTitleRow}>
                    <Text style={styles.shiftTitle}>{shift.title[state.language]}</Text>
                    <View style={styles.shiftRateCol}>
                      <Text style={styles.rateText}>
                        {formatEuro(shift.hourlyRate)}
                        <Text style={styles.rateUnit}>{t.common.perHour}</Text>
                      </Text>
                      <View style={styles.shiftFeePill}>
                        <Text style={styles.shiftFeeText}>
                          {interpolate(t.companyDashboard.shiftFeeTag, { fee: feeFormatted })}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text style={styles.shiftMeta}>
                    {formatShortDate(shift.dateISO, state.language)} • {shift.startTime}–
                    {shift.endTime} • {shift.city}
                  </Text>

                  <View style={styles.fillBarRow}>
                    <View style={styles.fillTrack}>
                      <View style={[styles.fillInner, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.fillLabel}>
                      {interpolate(t.companyDashboard.filledOf, {
                        filled,
                        total: shift.spotsTotal,
                      })}
                    </Text>
                  </View>

                  {shift.listingStatus === 'pending' ? (
                    <Text style={styles.pendingReview}>{t.market.pendingReview}</Text>
                  ) : null}
                  {shift.urgent ? <LiveMark label={t.market.liveWord} /> : null}
                  {shift.dateISO === todayISO ? (
                    <View style={styles.liveRow}>
                      <Pressable
                        onPress={() => setShiftUrgent(shift.id, !shift.urgent)}
                        style={styles.liveToggle}
                      >
                        <Text style={styles.liveToggleText}>
                          {shift.urgent ? t.market.liveTitle : t.market.urgentToggle}
                        </Text>
                      </Pressable>
                      {shift.urgent ? (
                        <View style={styles.raiseRow}>
                          <TextInput
                            value={draftPay}
                            onChangeText={(value) =>
                              setPayDrafts((prev) => ({ ...prev, [shift.id]: value }))
                            }
                            keyboardType="decimal-pad"
                            style={styles.raiseInput}
                          />
                          <Pressable
                            onPress={() => {
                              const next = Number(String(draftPay).replace(',', '.'));
                              if (!Number.isFinite(next) || next < shift.hourlyRate) {
                                showAlert(t.market.cannotLower, t.market.cannotLower);
                                return;
                              }
                              if (next < DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE) return;
                              raiseLivePay(shift.id, next);
                            }}
                            style={styles.raiseBtn}
                          >
                            <Text style={styles.raiseBtnText}>{t.market.raisePay}</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <View style={styles.cardFooter}>
                    {newAppsForShift > 0 ? (
                      <Pressable
                        onPress={() => tabNav.navigate('CompanyApplicants')}
                        style={styles.newAppsBadge}
                      >
                        <Ionicons name="people" size={13} color={theme.colors.primary} />
                        <Text style={styles.newAppsText}>
                          {interpolate(t.companyDashboard.newApplicantsBadge, {
                            count: newAppsForShift,
                          })}
                        </Text>
                      </Pressable>
                    ) : (
                      <View style={styles.langPill}>
                        <Text style={styles.langText}>
                          {shift.acceptedLanguages.join(' · ')}
                        </Text>
                      </View>
                    )}

                    <Pressable
                      onPress={() => tabNav.navigate('PostShift', { shiftId: shift.id })}
                      style={styles.previewBtn}
                    >
                      <Ionicons name="create-outline" size={14} color={theme.colors.ink} />
                      <Text style={styles.previewText}>{t.companyDashboard.editShift}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        stackNav.navigate('ShiftDetail', { shiftId: shift.id })
                      }
                      style={styles.previewBtn}
                    >
                      <Ionicons name="eye-outline" size={14} color={theme.colors.ink} />
                      <Text style={styles.previewText}>
                        {t.companyDashboard.previewAsWorker}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <LanguagePickerModal
        visible={langVisible}
        activeLanguage={state.language}
        title={t.languageSelect.title}
        onSelect={(lang) => setLanguage(lang, true)}
        onClose={() => setLangVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 130,
    gap: 16,
  },
  kpiHero: {
    borderRadius: 24,
    padding: 20,
    ...theme.shadow.floating,
  },
  companyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  companyMeta: {
    flex: 1,
  },
  companyName: {
    color: theme.colors.white,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  companySub: {
    color: theme.colors.onDarkSubtle,
    fontSize: 12,
    marginTop: 2,
  },
  portalTitle: {
    fontSize: 22,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
    letterSpacing: -0.5,
  },
  portalSub: {
    fontSize: 13,
    color: theme.colors.onDarkSubtle,
    marginTop: 2,
    marginBottom: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  kpiCell: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: 28,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  kpiHighlight: {
    color: theme.colors.cyanSoft,
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.onDarkSubtle,
    textAlign: 'center',
    marginTop: 2,
  },
  postWhiteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 15,
    backgroundColor: theme.colors.white,
  },
  postWhiteBtnPressed: {
    opacity: 0.9,
  },
  postWhiteBtnText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  feeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    padding: 18,
    gap: 8,
    ...theme.shadow.card,
  },
  feeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  feeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  feeBadgeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  feeRateLarge: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  feeDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.inkSecondary,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  feeEstRow: {
    marginTop: 2,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  feeEstText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  shiftCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    ...theme.shadow.card,
  },
  shiftCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sectorText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  planPill: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  planPillText: {
    color: theme.colors.white,
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  shiftTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  shiftTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    lineHeight: 22,
  },
  shiftRateCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  rateText: {
    fontSize: 19,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  rateUnit: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primary,
  },
  shiftFeePill: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  shiftFeeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  shiftMeta: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 4,
  },
  fillBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  fillTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.mutedSurface,
    overflow: 'hidden',
  },
  fillInner: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  fillLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkNav,
  },
  liveRow: { gap: 8, marginTop: 8 },
  pendingReview: {
    marginTop: 8,
    color: theme.colors.primary,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  liveToggle: {
    alignSelf: 'flex-start',
    backgroundColor: '#111114',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  liveToggleText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  raiseRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  raiseInput: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: theme.colors.ink,
  },
  raiseBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  raiseBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  newAppsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  newAppsText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  langPill: {
    paddingVertical: 4,
  },
  langText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  previewText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
});
