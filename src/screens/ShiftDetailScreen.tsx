import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { calculateDistanceKm } from '../data/dutchCities';
import { toLocalISODate } from '../data/seedShifts';
import { formatEuro, formatEuroAmount, formatFullDate, interpolate } from '../i18n';
import { formatDuration, formatHoursLeft, minutesUntilShiftStart, remainingBillableHours } from '../lib/liveArrival';
import { initialsFromName } from '../lib/companyMark';
import { cityCenter } from '../lib/geo';
import { estimateNetEarnings } from '../lib/netEstimate';
import { estimateRouteCached, getRememberedWorkerPoint, type RouteEstimate } from '../lib/routeDistance';
import { companyOwnsShift, workerSeesApplication } from '../lib/ownership';
import { useApp } from '../state/AppContext';
import { ApplyModal, type ApplyConfirmPayload } from '../components/ApplyModal';
import { CompanyLogo } from '../components/CompanyLogo';
import { PrimaryButton } from '../components/PrimaryButton';
import { SECTOR_ICONS } from '../components/SectorChips';
import { ShiftTimeline } from '../components/ShiftTimeline';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';
import { showAlert, showConfirm } from '../utils/alerts';
import { hapticSelection, hapticSuccess } from '../utils/haptics';
import { workerCanApply } from '../utils/profileReady';

export const ShiftDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShiftDetail'>>();
  const {
    state,
    t,
    toggleSaveShift,
    applyToShift,
    updateProfile,
    confirmShiftAgreement,
    simulateClientSelected,
    checkInShift,
    cancelApplication,
    openOrCreateShiftThread,
  } = useApp();

  const [applyOpen, setApplyOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [travel, setTravel] = useState<RouteEstimate | null>(null);

  const shift = useMemo(
    () => state.shifts.find((s) => s.id === route.params.shiftId),
    [state.shifts, route.params.shiftId]
  );

  const existingApplication = useMemo(
    () =>
      state.applications.find(
        (a) =>
          a.shiftId === route.params.shiftId &&
          a.status !== 'cancelled' &&
          workerSeesApplication(a, state.sessionEmail || state.profile.email)
      ),
    [state.applications, route.params.shiftId, state.sessionEmail, state.profile.email]
  );

  const hiddenPending = shift
    ? shift.listingStatus === 'pending' && !companyOwnsShift(shift, state) && !existingApplication
    : false;

  useEffect(() => {
    const origin = getRememberedWorkerPoint() ?? cityCenter(state.profile.city);
    if (!shift || shift.latitude == null || shift.longitude == null || !origin) {
      setTravel(null);
      return;
    }
    let cancel = false;
    void estimateRouteCached(origin, { lat: shift.latitude, lng: shift.longitude }).then((next) => {
      if (!cancel) setTravel(next);
    });
    return () => {
      cancel = true;
    };
  }, [shift, state.profile.city]);

  if (!shift || hiddenPending) {
    return (
      <SafeAreaView style={styles.missingContainer}>
        <PrimaryButton label={t.common.back} onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const saved = state.savedShiftIds.includes(shift.id);
  const running =
    Boolean(shift.urgent) &&
    shift.dateISO === toLocalISODate(new Date()) &&
    minutesUntilShiftStart(shift.dateISO, shift.startTime) <= 0;
  const payableHours = running
    ? remainingBillableHours(shift.dateISO, shift.endTime)
    : shift.durationHours;
  const cityDistance = calculateDistanceKm(state.profile.city, shift.city, shift.distanceKm);
  const displayDistance = travel?.car.distanceKm ?? cityDistance;
  const estTravel = displayDistance * 2 * shift.travelAllowancePerKm;

  const siblingShifts = state.shifts
    .filter(
      (item) =>
        item.companyName === shift.companyName &&
        item.title.en === shift.title.en &&
        item.spotsLeft > 0 &&
        item.dateISO >= toLocalISODate(new Date()) &&
        !state.applications.some(
          (application) => application.shiftId === item.id && application.status !== 'cancelled'
        )
    )
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || a.startTime.localeCompare(b.startTime));
  const dateChoices = siblingShifts.some((item) => item.id === shift.id)
    ? siblingShifts
    : [shift, ...siblingShifts];

  const handleConfirmApply = (payload: ApplyConfirmPayload) => {
    if (payload.profilePatch) updateProfile(payload.profilePatch);
    const created = payload.shiftIds.filter((id, index) =>
      Boolean(
        applyToShift(id, payload.note, {
          activeForHours: payload.activeForHours,
          idSuffix: String(index),
        })
      )
    );
    setApplyOpen(false);
    if (created.length === 0) return;

    showAlert(
      t.applyModal.successPendingTitle,
      `${t.applyModal.successPendingBody}\n${t.applyModal.successWindow.replace('{hours}', String(payload.activeForHours))}`
    );
  };

  const handleOpenChat = () => {
    const threadId = openOrCreateShiftThread(shift);
    navigation.navigate('ChatDetail', { threadId });
  };

  const handleOpenMaps = () => {
    const q = encodeURIComponent(`${shift.address}, ${shift.city}, Netherlands`);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${q}`).catch(() => {});
  };

  const handleConfirmDeal = () => {
    if (!existingApplication) return;
    hapticSuccess();
    confirmShiftAgreement(existingApplication.id);
  };

  const handleCancelOrDecline = () => {
    if (!existingApplication) return;
    showConfirm(
      t.schedule.cancelConfirmTitle,
      t.schedule.cancelConfirmBody,
      t.schedule.yesCancel,
      t.schedule.keepShift,
      () => cancelApplication(existingApplication.id),
      true
    );
  };

  const isAgreementConfirmed =
    existingApplication &&
    (existingApplication.status === 'confirmed' ||
      existingApplication.status === 'checked_in' ||
      existingApplication.status === 'submitted' ||
      existingApplication.status === 'approved' ||
      existingApplication.status === 'paid');

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        <SafeAreaView edges={['top']} style={styles.slimBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.circleBtn}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              hapticSelection();
              toggleSaveShift(shift.id);
            }}
            style={styles.circleBtn}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={saved ? theme.colors.primary : theme.colors.inkMuted}
            />
          </Pressable>
        </SafeAreaView>

        {/* Rounded White Temper Summary Sheet */}
        <View style={styles.summaryHeader}>
          <View style={styles.companyRow}>
            <CompanyLogo
              name={shift.companyName}
              initials={initialsFromName(shift.companyName)}
              logoUri={shift.companyLogoUri}
              color={shift.companyColor}
              size={46}
              borderRadius={14}
              borderWidth={1}
              borderColor={theme.colors.border}
            />
            <View style={styles.companyTextCol}>
              <Pressable onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}>
                <Text style={styles.companyName}>{shift.clientName?.trim() || shift.companyName}</Text>
              </Pressable>
              {shift.clientName?.trim() ? (
                <Text style={styles.ratingText}>
                  {interpolate(t.market.viaCompany, { company: shift.companyName })}
                </Text>
              ) : null}
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.ratingText}>
                  {shift.companyRating.toFixed(1)} · {t.sectors[shift.sector]}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.rateHeroValue}>
            {interpolate(t.market.netShift, {
              amount: formatEuroAmount(estimateNetEarnings(shift.hourlyRate, payableHours)),
            })}
          </Text>
          <Text style={styles.rateHeroUnit}>
            {running
              ? interpolate(t.market.remainingGross, {
                  amount: formatEuroAmount(Math.round(shift.hourlyRate * payableHours)),
                  time: formatHoursLeft(payableHours),
                })
              : interpolate(t.market.grossUnder, { amount: formatEuro(shift.hourlyRate) })}
          </Text>
          <Text style={styles.payBody}>{t.market.estimateFoot}</Text>

          <Text style={styles.title}>{shift.title[state.language]}</Text>
          <Text style={styles.summary}>{shift.summary[state.language]}</Text>
          <Pressable onPress={() => setPayOpen((open) => !open)} style={styles.payToggle}>
            <Text style={styles.payToggleText}>{t.market.howMuch}</Text>
            <Ionicons name={payOpen ? 'chevron-up' : 'chevron-down'} size={16} color={theme.colors.inkMuted} />
          </Pressable>
          {payOpen ? (
            <Text style={styles.payBody}>
              {interpolate(t.market.howMuchBody, {
                net: formatEuro(estimateNetEarnings(shift.hourlyRate, shift.durationHours)),
                gross: formatEuro(shift.hourlyRate),
              })}
            </Text>
          ) : null}

          {/* Clean Date, Time & Distance Chips */}
          <View style={styles.infoChipsWrap}>
            <View style={styles.chipBox}>
              <Ionicons name="calendar-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.chipBoxText}>
                {formatFullDate(shift.dateISO, state.language)} · {shift.startTime}–{shift.endTime}
              </Text>
            </View>
            <View style={styles.chipBox}>
              <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.chipBoxText}>
                {shift.durationHours}
                {t.common.hourShort} · {interpolate(t.shiftDetail.breakLabel, { minutes: shift.breakMinutes })}
              </Text>
            </View>
            <View style={styles.chipBox}>
              <Ionicons name="car-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.chipBoxText}>
                {displayDistance.toFixed(1)} {t.common.km} (+{formatEuro(estTravel)})
              </Text>
            </View>
            <View style={styles.chipBox}>
              <Ionicons name="people-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.chipBoxText}>
                {shift.spotsLeft <= 0
                  ? t.discover.crewSelected
                  : interpolate(t.shiftDetail.spotsRemaining, { count: shift.spotsLeft })}
              </Text>
            </View>
          </View>

          <Pressable onPress={handleOpenMaps} style={styles.mapsRow}>
            <Ionicons name="location-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.mapsAddr}>
              {shift.address}, {shift.city}
            </Text>
            <Text style={styles.mapsLink}>{t.shiftDetail.openMaps} →</Text>
          </Pressable>
        </View>

        <View style={styles.cards}>
          {/* Status Timeline when user has applied */}
          {existingApplication && existingApplication.status !== 'cancelled' && (
            <View style={styles.timelineBlock}>
              <ShiftTimeline
                status={existingApplication.status}
                t={t}
                variant="detailed"
                workerRating={existingApplication.workerRating}
              />
              {existingApplication.status === 'pending' && (
                <PrimaryButton
                  label={t.schedule.demoClientSelect}
                  variant="secondary"
                  icon="sparkles-outline"
                  compact
                  onPress={() => {
                    hapticSelection();
                    simulateClientSelected(existingApplication.id);
                  }}
                />
              )}
              {existingApplication.status === 'confirmed' && (
                <PrimaryButton
                  label={t.schedule.checkIn}
                  icon="log-in-outline"
                  compact
                  onPress={() => {
                    hapticSuccess();
                    checkInShift(existingApplication.id);
                  }}
                />
              )}
              {existingApplication.status === 'approved' && (
                <PrimaryButton
                  label={t.shiftDetail.goToEarnings}
                  variant="success"
                  icon="wallet-outline"
                  compact
                  onPress={() => navigation.navigate('MainTabs', { screen: 'Money' })}
                />
              )}
            </View>
          )}

          {/* Card 1: Requirements, Dutch & Dress Code */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.cardTitle}>{t.shiftDetail.requirements}</Text>
            </View>

            {shift.requirements[state.language].map((req, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Ionicons name="checkmark-circle" size={15} color={theme.colors.primary} />
                <Text style={styles.bulletText}>{req}</Text>
              </View>
            ))}

            <View style={styles.compactFooter}>
              <Text style={styles.dressCodeLine}>
                <Text style={styles.dressLabel}>{t.shiftDetail.dressCode}: </Text>
                {shift.dressCode[state.language]}
              </Text>
              <View style={styles.langChips}>
                {shift.acceptedLanguages.map((code) => (
                  <View key={code} style={styles.langPill}>
                    <Text style={styles.langPillText}>{code}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Card 2: Key Tasks & Protection */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name={SECTOR_ICONS[shift.sector]} size={18} color={theme.colors.primary} />
              <Text style={styles.cardTitle}>{t.shiftDetail.tasks}</Text>
            </View>
            {shift.tasks[state.language].map((task, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}>{task}</Text>
              </View>
            ))}
            <View style={styles.cancelBanner}>
              <Ionicons name="time-outline" size={15} color={theme.colors.primaryDark} />
              <Text style={styles.cancelNote}>{t.shiftDetail.cancelPolicy}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="navigate-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.cardTitle}>{t.market.travelHeading}</Text>
            </View>
            {travel ? (
              <>
                {travel.walk.minutes <= 60 ? (
                  <Text style={styles.travelLine}>
                    🚶 {formatDuration(travel.walk.minutes)} · {travel.walk.distanceKm.toFixed(1).replace('.', ',')} km
                  </Text>
                ) : null}
                {travel.bike.minutes <= 120 ? (
                  <Text style={styles.travelLine}>
                    🚲 {formatDuration(travel.bike.minutes)} · {travel.bike.distanceKm.toFixed(1).replace('.', ',')} km
                  </Text>
                ) : null}
                <Text style={styles.travelLine}>
                  🚗 {formatDuration(travel.car.minutes)} · {travel.car.distanceKm.toFixed(1).replace('.', ',')} km
                </Text>
              </>
            ) : (
              <Text style={styles.bulletText}>{t.market.distanceOff}</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA Bar */}
      <SafeAreaView edges={['bottom']} style={styles.bottomSafe}>
        {state.activeRole === 'company' ? (
          <View style={styles.appliedBar}>
            <PrimaryButton
              label={t.common.back}
              variant="outline"
              onPress={() => navigation.goBack()}
              style={styles.mainCta}
            />
          </View>
        ) : !existingApplication && shift.spotsLeft <= 0 ? (
          <View style={styles.appliedBar}>
            <View style={styles.fullBanner}>
              <Ionicons name="people" size={18} color={theme.colors.warning} />
              <Text style={styles.fullBannerText}>{t.shiftDetail.crewSelectedFull}</Text>
            </View>
          </View>
        ) : !existingApplication ? (
          <View style={styles.appliedBar}>
            <PrimaryButton
              label={t.shiftDetail.applySimple}
              onPress={() => setApplyOpen(true)}
              style={styles.mainCta}
            />
          </View>
        ) : existingApplication.status === 'pending' ? (
          <View style={styles.appliedBar}>
            <View style={styles.waitingPill}>
              <Ionicons name="hourglass-outline" size={16} color={theme.colors.primaryDark} />
              <Text style={styles.waitingText} numberOfLines={1}>
                {t.shiftDetail.waitingClient}
              </Text>
            </View>
            <PrimaryButton
              label={t.shiftDetail.cancelApplication}
              variant="danger"
              compact
              onPress={handleCancelOrDecline}
              style={styles.compactRightBtn}
            />
          </View>
        ) : existingApplication.status === 'selected' ? (
          <View style={styles.selectedBarWrap}>
            <View style={styles.selectedPromptRow}>
              <Ionicons name="sparkles" size={15} color={theme.colors.success} />
              <Text style={styles.selectedPromptText}>{t.shiftDetail.selectedPrompt}</Text>
            </View>
            <View style={styles.appliedBar}>
              <PrimaryButton
                label={t.shiftDetail.declineOffer}
                variant="outline"
                compact
                onPress={handleCancelOrDecline}
                style={styles.declineBtn}
              />
              <PrimaryButton
                label={t.shiftDetail.confirmDealCta}
                icon="checkmark-circle"
                compact
                onPress={handleConfirmDeal}
                style={styles.confirmBtn}
              />
            </View>
          </View>
        ) : isAgreementConfirmed ? (
          <View style={styles.appliedBar}>
            <PrimaryButton
              label={t.shiftDetail.messageClient}
              variant="outline"
              icon="chatbubble-outline"
              compact
              onPress={handleOpenChat}
              style={styles.chatBtn}
            />
            <PrimaryButton
              label={
                existingApplication.status === 'approved'
                  ? t.shiftDetail.goToEarnings
                  : t.shiftDetail.openSchedule
              }
              icon={
                existingApplication.status === 'approved'
                  ? 'wallet-outline'
                  : 'calendar-outline'
              }
              compact
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: existingApplication.status === 'approved' ? 'Money' : 'Shifts',
                })
              }
              style={styles.schedBtn}
            />
          </View>
        ) : null}
      </SafeAreaView>

      <ApplyModal
        visible={applyOpen}
        shift={shift}
        siblingShifts={dateChoices}
        profile={state.profile}
        needsProfile={!workerCanApply(state.profile)}
        language={state.language}
        t={t}
        onClose={() => setApplyOpen(false)}
        onConfirm={handleConfirmApply}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  missingContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  scrollBody: {
    paddingBottom: 120,
  },
  slimBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  payToggle: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  payToggleText: {
    fontSize: 14,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  payBody: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.inkMuted,
    fontFamily: 'PlusJakartaSans_500Medium',
    marginBottom: 8,
  },
  photoHeroWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    minHeight: 230,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: theme.colors.mutedSurface,
  },
  photoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  heroNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  heroBottomRibbon: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  photoDutchPill: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  photoDutchReq: {
    backgroundColor: 'rgba(180, 83, 9, 0.92)',
  },
  photoDutchFree: {
    backgroundColor: 'rgba(13, 138, 78, 0.92)',
  },
  photoDutchText: {
    color: theme.colors.white,
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  summaryHeader: {
    backgroundColor: theme.colors.surface,
    marginTop: -18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  companyTextCol: {
    flex: 1,
  },
  companyName: {
    color: theme.colors.ink,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingText: {
    color: theme.colors.inkSecondary,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  rateHeroValue: {
    fontSize: 40,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  rateHeroUnit: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primary,
  },
  rateHeroEst: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
  },
  title: {
    color: theme.colors.ink,
    fontSize: 23,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: -0.6,
    lineHeight: 28,
  },
  summary: {
    color: theme.colors.inkSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  infoChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  chipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipBoxText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  mapsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  mapsAddr: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  mapsLink: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  cards: {
    padding: 16,
    gap: 14,
  },
  timelineBlock: {
    gap: 10,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    ...theme.shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
    marginTop: 7,
  },
  travelLine: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.inkNav,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  compactFooter: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
    gap: 8,
  },
  dressCodeLine: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    lineHeight: 18,
  },
  dressLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  langChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  langPill: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  langPillText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  cancelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  cancelNote: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
  },
  bottomSafe: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  appliedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mainCta: {
    flex: 1,
  },
  fullBanner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.warningBg,
    borderWidth: 1,
    borderColor: theme.colors.warningBorder,
    borderRadius: theme.radius.button,
    paddingVertical: 13,
  },
  fullBannerText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.warning,
  },
  waitingPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  waitingText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  compactRightBtn: {
    paddingHorizontal: 16,
  },
  selectedBarWrap: {
    gap: 8,
  },
  selectedPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.successBg,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  selectedPromptText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  declineBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 2,
  },
  chatBtn: {
    flex: 1,
  },
  schedBtn: {
    flex: 1.5,
  },
});
