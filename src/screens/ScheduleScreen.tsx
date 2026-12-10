import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { calculateDistanceKm } from '../data/dutchCities';
import { formatEuro, formatShortDate, interpolate } from '../i18n';
import { workerSeesApplication } from '../lib/ownership';
import { useApp } from '../state/AppContext';
import { CompanyLogo } from '../components/CompanyLogo';
import { EmptyState } from '../components/EmptyState';
import { PrimaryButton } from '../components/PrimaryButton';
import { ShiftCard } from '../components/ShiftCard';
import { ShiftTimeline } from '../components/ShiftTimeline';
import { StarRatingPicker } from '../components/StarRatingPicker';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';
import type { Shift, ShiftApplication } from '../types';
import { showConfirm } from '../utils/alerts';
import { hapticSuccess } from '../utils/haptics';

type ScheduleTab = 'upcoming' | 'pending' | 'completed' | 'saved';

const BREAK_OPTIONS = [0, 15, 30, 45];

function formatElapsedHMS(startIso: string | undefined, nowMs: number): string {
  if (!startIso) return '00:00:00';
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(startIso).getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export const ScheduleScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    state,
    t,
    toggleSaveShift,
    confirmShiftAgreement,
    simulateClientSelected,
    cancelApplication,
    checkInShift,
    checkOutShift,
    demoApproveHours,
    openOrCreateShiftThread,
  } = useApp();

  const [tab, setTab] = useState<ScheduleTab>('upcoming');
  const [nowMs, setNowMs] = useState(Date.now());
  const [checkoutTarget, setCheckoutTarget] = useState<{
    app: ShiftApplication;
    shift: Shift;
  } | null>(null);
  const [workedMinutes, setWorkedMinutes] = useState(60);
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [checkoutRating, setCheckoutRating] = useState(0);

  const myApplications = state.applications.filter((app) =>
    workerSeesApplication(app, state.sessionEmail || state.profile.email)
  );
  const hasCheckedIn = myApplications.some((a) => a.status === 'checked_in');

  useEffect(() => {
    if (!hasCheckedIn) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasCheckedIn]);

  const shiftById = useMemo(
    () => new Map(state.shifts.map((s) => [s.id, s])),
    [state.shifts]
  );

  const upcomingItems = useMemo(
    () =>
      myApplications
        .filter((a) => a.status === 'confirmed' || a.status === 'checked_in')
        .map((app) => ({ app, shift: shiftById.get(app.shiftId) }))
        .filter((item): item is { app: ShiftApplication; shift: Shift } => Boolean(item.shift)),
    [myApplications, shiftById]
  );

  const pendingItems = useMemo(
    () =>
      myApplications
        .filter((a) => a.status === 'pending' || a.status === 'selected')
        .sort((a, b) => (a.status === 'selected' && b.status !== 'selected' ? -1 : 1))
        .map((app) => ({ app, shift: shiftById.get(app.shiftId) }))
        .filter((item): item is { app: ShiftApplication; shift: Shift } => Boolean(item.shift)),
    [myApplications, shiftById]
  );

  const completedItems = useMemo(
    () =>
      myApplications
        .filter((a) => a.status === 'submitted' || a.status === 'approved' || a.status === 'paid' || a.outcome === 'completed' || a.outcome === 'no_show')
        .map((app) => ({ app, shift: shiftById.get(app.shiftId) }))
        .filter((item): item is { app: ShiftApplication; shift: Shift } => Boolean(item.shift)),
    [myApplications, shiftById]
  );

  const savedShifts = useMemo(
    () =>
      state.savedShiftIds
        .map((id) => shiftById.get(id))
        .filter((s): s is Shift => Boolean(s)),
    [state.savedShiftIds, shiftById]
  );

  const openCheckoutModal = (app: ShiftApplication, shift: Shift) => {
    const elapsedMins = app.checkedInAt
      ? Math.max(15, Math.round((Date.now() - new Date(app.checkedInAt).getTime()) / 60000))
      : shift.durationHours * 60;
    setWorkedMinutes(elapsedMins);
    setBreakMinutes(shift.breakMinutes);
    setCheckoutRating(0);
    setCheckoutTarget({ app, shift });
  };

  const handleConfirmCancel = (app: ShiftApplication) => {
    showConfirm(
      t.schedule.cancelConfirmTitle,
      t.schedule.cancelConfirmBody,
      t.schedule.yesCancel,
      t.schedule.keepShift,
      () => cancelApplication(app.id),
      true
    );
  };

  const handleCheckoutSubmit = () => {
    if (!checkoutTarget || checkoutRating < 1) return;
    hapticSuccess();
    checkOutShift(checkoutTarget.app.id, workedMinutes, breakMinutes, checkoutRating);
    setCheckoutTarget(null);
    setTab('completed');
  };

  const tabs: Array<{ key: ScheduleTab; label: string; count: number }> = [
    { key: 'upcoming', label: t.schedule.upcoming, count: upcomingItems.length },
    { key: 'pending', label: t.schedule.pending, count: pendingItems.length },
    { key: 'completed', label: t.schedule.completed, count: completedItems.length },
    { key: 'saved', label: t.schedule.saved, count: savedShifts.length },
  ];

  const renderApplicationCard = ({
    item,
  }: {
    item: { app: ShiftApplication; shift: Shift };
  }) => {
    const { app, shift } = item;
    const isCheckedIn = app.status === 'checked_in';
    const isSelected = app.status === 'selected';
    const isConfirmed = app.status === 'confirmed';
    const isPending = app.status === 'pending';
    const isSubmitted = app.status === 'submitted';
    const isApproved = app.status === 'approved';

    const statusBadgeText =
      app.status === 'checked_in'
        ? t.schedule.liveShift
        : app.status === 'selected'
          ? t.schedule.statusSelected
          : app.status === 'confirmed'
            ? t.schedule.statusConfirmed
            : app.status === 'pending'
              ? t.schedule.statusPending
              : app.status === 'submitted'
                ? t.schedule.statusSubmitted
                : app.status === 'approved'
                  ? t.schedule.statusApproved
                  : t.schedule.statusPaid;

    const grossDisplay =
      app.grossEarnings !== undefined
        ? formatEuro(app.grossEarnings + (app.travelCompensation ?? 0))
        : formatEuro(shift.hourlyRate * shift.durationHours);

    return (
      <Pressable
        onPress={() => navigation.navigate('ShiftDetail', { shiftId: shift.id })}
        style={styles.card}
      >
        <View style={styles.cardTop}>
          <CompanyLogo
            name={shift.companyName}
            initials={shift.companyInitials}
            color={shift.companyColor}
            size={44}
            borderRadius={13}
            borderWidth={1}
            borderColor={theme.colors.border}
          />
          <View style={styles.cardHeaderText}>
            <Text style={styles.companyName}>{shift.companyName}</Text>
            <Text style={styles.shiftTitle} numberOfLines={2}>
              {shift.title[state.language]}
            </Text>
          </View>
          <View style={styles.topRightCol}>
            <Text style={styles.cardEarnings}>{grossDisplay}</Text>
            <View
              style={[
                styles.statusPill,
                isCheckedIn || isConfirmed || isApproved || app.status === 'paid'
                  ? styles.pillSuccess
                  : styles.pillPending,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isCheckedIn || isConfirmed || isApproved || app.status === 'paid'
                    ? styles.textSuccess
                    : styles.textPending,
                ]}
              >
                {statusBadgeText}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.chip}>
            <Ionicons name="calendar-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.chipText}>
              {formatShortDate(shift.dateISO, state.language)} · {shift.startTime}–{shift.endTime}
            </Text>
          </View>
          <View style={styles.chip}>
            <Ionicons name="location-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.chipText} numberOfLines={1}>
              {shift.city}
            </Text>
          </View>
        </View>

        <ShiftTimeline status={app.status} t={t} variant="compact" />

        {isCheckedIn && (
          <View style={styles.liveBox}>
            <View style={styles.liveLeft}>
              <View style={styles.liveDot} />
              <Text style={styles.liveLabel}>{t.schedule.elapsed}</Text>
            </View>
            <Text style={styles.timerValue}>
              {formatElapsedHMS(app.checkedInAt, nowMs)}
            </Text>
          </View>
        )}

        {isPending && (
          <Text style={styles.helperNote}>{t.schedule.awaitingClient}</Text>
        )}
        {isSubmitted && (
          <Text style={styles.helperNote}>{t.schedule.awaitingApproval}</Text>
        )}

        {isConfirmed && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.schedule.checkIn}
              icon="log-in-outline"
              compact
              onPress={() => {
                hapticSuccess();
                checkInShift(app.id);
              }}
              style={styles.flex2}
            />
            <Pressable
              onPress={() => {
                const threadId = openOrCreateShiftThread(shift);
                navigation.navigate('ChatDetail', { threadId });
              }}
              style={styles.iconActionBtn}
            >
              <Ionicons name="chatbubble-outline" size={19} color={theme.colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => handleConfirmCancel(app)}
              style={[styles.iconActionBtn, styles.cancelActionBtn]}
            >
              <Ionicons name="close-outline" size={20} color={theme.colors.danger} />
            </Pressable>
          </View>
        )}

        {isCheckedIn && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.schedule.checkOut}
              variant="success"
              icon="checkmark-done-outline"
              compact
              onPress={() => openCheckoutModal(app, shift)}
              style={styles.flex1}
            />
          </View>
        )}

        {isSelected && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.schedule.confirmDealBtn}
              icon="checkmark-circle"
              compact
              onPress={() => {
                hapticSuccess();
                confirmShiftAgreement(app.id);
                setTab('upcoming');
              }}
              style={styles.flex2}
            />
            <PrimaryButton
              label={t.shiftDetail.declineOffer}
              variant="danger"
              compact
              onPress={() => handleConfirmCancel(app)}
              style={styles.flex1}
            />
          </View>
        )}

        {isPending && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.schedule.demoClientSelect}
              variant="secondary"
              icon="sparkles-outline"
              compact
              onPress={() => simulateClientSelected(app.id)}
              style={styles.flex2}
            />
            <PrimaryButton
              label={t.common.cancel}
              variant="danger"
              compact
              onPress={() => handleConfirmCancel(app)}
              style={styles.flex1}
            />
          </View>
        )}

        {isSubmitted && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.schedule.demoApproveHours}
              variant="secondary"
              icon="checkmark-circle-outline"
              compact
              onPress={() => {
                demoApproveHours(app.id);
              }}
              style={styles.flex1}
            />
          </View>
        )}

        {isApproved && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.shiftDetail.goToEarnings}
              variant="success"
              icon="wallet-outline"
              compact
              onPress={() => navigation.navigate('MainTabs', { screen: 'Money' })}
              style={styles.flex1}
            />
          </View>
        )}

        {typeof app.workerRating === 'number' && (
          <View style={styles.ratedRow}>
            <Ionicons name="star" size={13} color="#F59E0B" />
            <Text style={styles.ratedText}>
              {interpolate(t.schedule.ratedStars, { stars: app.workerRating })}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const checkoutHours = Number((workedMinutes / 60).toFixed(2));
  const checkoutGross = checkoutTarget
    ? Number((checkoutHours * checkoutTarget.shift.hourlyRate).toFixed(2))
    : 0;
  const checkoutTravel = checkoutTarget
    ? Number(
        (
          checkoutTarget.shift.distanceKm *
          2 *
          checkoutTarget.shift.travelAllowancePerKm
        ).toFixed(2)
      )
    : 0;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={[]} style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.screenTitle}>{t.schedule.title}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[styles.segTab, active && styles.segTabActive]}
              >
                <Text style={[styles.segLabel, active && styles.segLabelActive]}>
                  {item.label}
                </Text>
                <View style={[styles.segBadge, active && styles.segBadgeActive]}>
                  <Text
                    style={[styles.segBadgeText, active && styles.segBadgeTextActive]}
                  >
                    {item.count}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {tab === 'saved' ? (
        <FlatList
          data={savedShifts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ShiftCard
              shift={item}
              language={state.language}
              t={t}
              saved
              distanceKmOverride={calculateDistanceKm(state.profile.city, item.city, item.distanceKm)}
              onPress={() => navigation.navigate('ShiftDetail', { shiftId: item.id })}
              onToggleSave={() => toggleSaveShift(item.id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title={t.schedule.emptySavedTitle}
              body={t.schedule.emptySavedBody}
              actionLabel={t.schedule.browseShifts}
              onAction={() => navigation.navigate('MainTabs', { screen: 'Shifts', params: { segment: 'find' } })}
            />
          }
        />
      ) : (
        <FlatList
          data={
            tab === 'upcoming'
              ? upcomingItems
              : tab === 'pending'
                ? pendingItems
                : completedItems
          }
          keyExtractor={(item) => item.app.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderApplicationCard}
          ListEmptyComponent={
            <EmptyState
              icon={
                tab === 'upcoming'
                  ? 'calendar-outline'
                  : tab === 'pending'
                    ? 'hourglass-outline'
                    : 'checkmark-done-circle-outline'
              }
              title={
                tab === 'upcoming'
                  ? t.schedule.emptyUpcomingTitle
                  : tab === 'pending'
                    ? t.schedule.emptyPendingTitle
                    : t.schedule.emptyCompletedTitle
              }
              body={
                tab === 'upcoming'
                  ? t.schedule.emptyUpcomingBody
                  : tab === 'pending'
                    ? t.schedule.emptyPendingBody
                    : t.schedule.emptyCompletedBody
              }
              actionLabel={t.schedule.browseShifts}
              onAction={() => navigation.navigate('MainTabs', { screen: 'Shifts', params: { segment: 'find' } })}
            />
          }
        />
      )}

      {/* Check-Out Modal (Worker submits hours + mandatory 1–5 star rating for company) */}
      <Modal
        visible={Boolean(checkoutTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setCheckoutTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCheckoutTarget(null)} />
          {checkoutTarget && (
            <View style={styles.modalSheet}>
              <View style={styles.handle} />
              <Text style={styles.modalTitle}>{t.schedule.checkoutModalTitle}</Text>
              <Text style={styles.modalBody}>{t.schedule.checkoutModalBody}</Text>

              <View style={styles.checkoutSummary}>
                <Text style={styles.checkoutLabel}>{t.schedule.workedTime}</Text>
                <Text style={styles.checkoutHours}>
                  {checkoutHours} {t.common.hours} ({workedMinutes} {t.common.minutes})
                </Text>

                <PrimaryButton
                  label={interpolate(t.schedule.useScheduledDemo, {
                    hours: checkoutTarget.shift.durationHours,
                  })}
                  variant="secondary"
                  compact
                  icon="time-outline"
                  onPress={() =>
                    setWorkedMinutes(Math.round(checkoutTarget.shift.durationHours * 60))
                  }
                  style={styles.demoHoursBtn}
                />
              </View>

              <Text style={styles.breakHeader}>{t.schedule.breakMinutes}</Text>
              <View style={styles.breakRow}>
                {BREAK_OPTIONS.map((mins) => {
                  const active = breakMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => setBreakMinutes(mins)}
                      style={[styles.breakChip, active && styles.breakChipActive]}
                    >
                      <Text style={[styles.breakText, active && styles.breakTextActive]}>
                        {mins} {t.common.minutes}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.totalsCard}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t.schedule.estimatedGross}</Text>
                  <Text style={styles.totalValue}>{formatEuro(checkoutGross)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t.schedule.travelBonus}</Text>
                  <Text style={styles.totalValue}>{formatEuro(checkoutTravel)}</Text>
                </View>
              </View>

              <View style={styles.ratingBox}>
                <Text style={styles.ratingTitle}>
                  {interpolate(t.schedule.rateClientTitle, {
                    company: checkoutTarget.shift.companyName,
                  })}
                </Text>
                <StarRatingPicker value={checkoutRating} onChange={setCheckoutRating} size={34} />
                <Text style={styles.ratingHint}>{t.schedule.ratingHint}</Text>
              </View>

              <View style={styles.modalFooter}>
                <PrimaryButton
                  label={t.common.cancel}
                  variant="outline"
                  onPress={() => setCheckoutTarget(null)}
                  style={styles.flex1}
                />
                <PrimaryButton
                  label={t.schedule.submitHours}
                  disabled={checkoutRating < 1}
                  onPress={handleCheckoutSubmit}
                  style={styles.flex2}
                />
              </View>
            </View>
          )}
        </View>
      </Modal>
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
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  screenTitle: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.6,
  },
  tabsScroll: {
    gap: 8,
  },
  segTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  segTabActive: {
    backgroundColor: theme.colors.primary,
  },
  segLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  segLabelActive: {
    color: theme.colors.white,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  segBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  segBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  segBadgeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
  },
  segBadgeTextActive: {
    color: theme.colors.white,
  },
  listContent: {
    paddingTop: 16,
    paddingBottom: 130,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    marginHorizontal: theme.spacing.lg,
    marginBottom: 14,
    ...theme.shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    marginBottom: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  companyName: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
  },
  shiftTitle: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginTop: 2,
    lineHeight: 21,
  },
  topRightCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  cardEarnings: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  statusPill: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  pillSuccess: {
    backgroundColor: theme.colors.successBg,
  },
  pillPending: {
    backgroundColor: theme.colors.warningBg,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  textSuccess: {
    color: theme.colors.success,
  },
  textPending: {
    color: theme.colors.warning,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  liveBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    backgroundColor: theme.colors.successBg,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  liveLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.success,
  },
  liveLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.success,
  },
  timerValue: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
    fontVariant: ['tabular-nums'],
  },
  helperNote: {
    marginTop: 10,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.button,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.secondarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelActionBtn: {
    backgroundColor: theme.colors.dangerBg,
    borderColor: theme.colors.dangerBorder,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginBottom: 4,
  },
  modalBody: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    marginBottom: 14,
  },
  checkoutSummary: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    padding: 14,
    marginBottom: 14,
  },
  checkoutLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
  },
  checkoutHours: {
    fontSize: 19,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginTop: 2,
  },
  demoHoursBtn: {
    marginTop: 10,
  },
  breakHeader: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkNav,
    marginBottom: 8,
  },
  breakRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  breakChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.formSurface,
    alignItems: 'center',
  },
  breakChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  breakText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  breakTextActive: {
    color: theme.colors.white,
  },
  totalsCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    marginBottom: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
  },
  totalValue: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
  },
  ratedRow: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.warningBg,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  ratedText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.warning,
  },
  ratingBox: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  ratingTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  ratingHint: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
  },
});
