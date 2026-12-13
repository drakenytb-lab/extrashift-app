import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { formatEuro, formatShortDate, interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { BrandLogo } from '../components/home/BrandLogo';
import { getShot } from '../shot/iosShot';
import { EmptyState } from '../components/EmptyState';
import { PrimaryButton } from '../components/PrimaryButton';
import { ShiftTimeline } from '../components/ShiftTimeline';
import type { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/home/ScreenChrome';
import { computeLivePay, demoLiveCards, formatHM } from '../components/home/livePay';
import { useAmsterdamClock } from '../components/home/useLiveQuote';
import { theme } from '../theme/tokens';
import { showAlert } from '../utils/alerts';
import { hapticSuccess } from '../utils/haptics';

type HistoryFilter = 'all' | 'paid' | 'pending';

function InstantPayIcon() {
  return (
    <View style={styles.instantIcon}>
      <Ionicons name="wallet" size={18} color="#7C3AED" />
      <View style={styles.instantBolt}>
        <Ionicons name="flash" size={11} color="#F5C400" />
      </View>
    </View>
  );
}

function LiveShiftPay({ onOpen }: { onOpen: (shiftId: string) => void }) {
  const clock = useAmsterdamClock();
  const cards = useMemo(() => demoLiveCards(clock.minutes), [Math.floor(clock.minutes / 30)]);
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.sectionTitle}>Live shifts</Text>
      {cards.map((card) => {
        const pay = computeLivePay(card, clock.minutes, clock.seconds);
        return (
          <Pressable key={card.id} onPress={() => onOpen(card.id)} style={styles.livePayCard}>
            <BrandLogo name={card.company} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={styles.livePayTitle} numberOfLines={1}>{card.title}</Text>
              <Text style={styles.livePayMeta} numberOfLines={1}>Arrive at {formatHM(pay.arriveMin)} · {card.company}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.livePayNet}>€{pay.net}</Text>
              <Text style={styles.livePayInstant}>€{pay.instant} after</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export const EarningsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, t, requestDirectPay } = useApp();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [directPayOpen, setDirectPayOpen] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const scrollRef = useRef<{ scrollTo: (options: { y: number; animated?: boolean }) => void } | null>(null);

  const shiftById = useMemo(
    () => new Map(state.shifts.map((s) => [s.id, s])),
    [state.shifts]
  );

  const metrics = useMemo(() => {
    const approvedApps = state.applications.filter((a) => a.status === 'approved');
    const submittedApps = state.applications.filter((a) => a.status === 'submitted');
    const paidApps = state.applications.filter((a) => a.status === 'paid');

    const sumApp = (list: typeof approvedApps) =>
      list.reduce(
        (acc, a) => acc + (a.grossEarnings ?? 0) + (a.travelCompensation ?? 0),
        0
      );

    const available = sumApp(approvedApps);
    const pending = sumApp(submittedApps);
    const thisMonth = available + sumApp(paidApps);
    const totalMinutes = [...approvedApps, ...paidApps, ...submittedApps].reduce(
      (acc, a) => acc + (a.workedMinutes ?? 0),
      0
    );

    return {
      available,
      pending,
      thisMonth,
      totalHours: (totalMinutes / 60).toFixed(1),
    };
  }, [state.applications]);

  const directPayFee = 0;
  const netDirectPay = metrics.available;

  const historyItems = useMemo(() => {
    const completedApps = state.applications
      .filter(
        (a) => a.status === 'submitted' || a.status === 'approved' || a.status === 'paid'
      )
      .filter((a) => {
        if (filter === 'paid') return a.status === 'paid';
        if (filter === 'pending')
          return a.status === 'submitted' || a.status === 'approved';
        return true;
      });
    return completedApps;
  }, [state.applications, filter]);

  const handleConfirmDirectPay = () => {
    const payout = requestDirectPay();
    setDirectPayOpen(false);
    if (!payout) return;
    hapticSuccess();
    showAlert(
      t.earnings.payoutSuccessTitle,
      `${t.earnings.payoutSuccessBody}\n\n${formatEuro(payout.netAmount)} → ${payout.ibanMasked}`
    );
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.screenTitle}>{t.earnings.title}</Text>
      </SafeAreaView>

      <ScrollView
        ref={(node) => {
          scrollRef.current = node as { scrollTo: (options: { y: number; animated?: boolean }) => void } | null;
        }}
        showsVerticalScrollIndicator={false}
        style={{ marginBottom: 108 }}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Inset 24px ExtraShift Brand Gradient Wallet Card */}
        <LinearGradient
          colors={theme.gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.walletTop}>
            <Text style={styles.walletLabel}>{t.earnings.availableDirectPay}</Text>
            <View style={styles.instantPill}>
              <Ionicons name="wallet-outline" size={12} color={theme.colors.primaryDark} />
              <Text style={styles.instantPillText}>{t.earnings.directPayTag}</Text>
            </View>
          </View>

          <Text style={styles.walletAmount}>{formatEuro(metrics.available)}</Text>
          <Pressable onPress={() => setShowStats((value) => !value)} style={{ marginTop: 14, marginBottom: 16 }}>
            <Text style={styles.statLabel}>{showStats ? 'Hide details' : 'Details'}</Text>
          </Pressable>
          {showStats ? <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t.earnings.pendingApproval}</Text>
              <Text style={styles.statValue}>{formatEuro(metrics.pending)}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t.earnings.thisMonth}</Text>
              <Text style={styles.statValue}>{formatEuro(metrics.thisMonth)}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t.earnings.totalHours}</Text>
              <Text style={styles.statValue}>
                {metrics.totalHours}
                {t.common.hourShort}
              </Text>
            </View>
          </View> : null}

          <Pressable
            onPress={() => {
              if (metrics.available <= 0) return;
              setDirectPayOpen(true);
            }}
            disabled={metrics.available <= 0}
            style={({ pressed }) => [
              styles.dpWhiteBtn,
              metrics.available <= 0 && styles.dpWhiteBtnDisabled,
              pressed && metrics.available > 0 && styles.dpWhiteBtnPressed,
            ]}
          >
            <Ionicons name="arrow-forward-circle-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.dpWhiteBtnText}>{t.earnings.requestDirectPay}</Text>
          </Pressable>

          {metrics.available <= 0 && (
            <Text style={styles.noBalanceHint}>{t.earnings.noBalanceHint}</Text>
          )}
        </LinearGradient>

        {/* DirectPay Payout Flow Strip */}
        <LiveShiftPay onOpen={(shiftId) => navigation.navigate('HomeShift', { shiftId })} />

        <View
          style={{ gap: 16 }}
          onLayout={(event) => {
            if (getShot()?.screen !== 'payouts') return;
            scrollRef.current?.scrollTo({
              y: Math.max(0, event.nativeEvent.layout.y - 8),
              animated: false,
            });
          }}
        >
        <Pressable onPress={() => navigation.navigate('InstantPayHelp')} style={styles.flowCard}>
          <InstantPayIcon />
          <View style={styles.flowCopy}>
            <Text style={styles.flowTitle}>{t.earnings.payoutFlowTitle}</Text>
            <Text style={styles.flowSub}>How instant pay, escrow and payslips work</Text>
          </View>
        </Pressable>

        {/* Payout receipts */}
        {state.payouts.length > 0 && filter !== 'pending' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.earnings.receiptsTitle}</Text>
            {state.payouts.map((payout) => (
              <View key={payout.id} style={styles.payoutCard}>
                <InstantPayIcon />
                <View style={styles.payoutInfo}>
                  <Text style={styles.payoutTitle}>
                    {t.earnings.directPayTag} → {payout.ibanMasked}
                  </Text>
                  <Text style={styles.payoutMeta}>
                    {formatShortDate(payout.createdAt.slice(0, 10), state.language)} •{' '}
                    {t.earnings.feeLabel}: {formatEuro(payout.feeAmount)}
                  </Text>
                </View>
                <Text style={styles.payoutNet}>{formatEuro(payout.netAmount)}</Text>
              </View>
            ))}
          </View>
        )}
        </View>

        {/* Shift Earnings Breakdown + Timeline */}
        <View style={styles.section}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>{t.earnings.historyTitle}</Text>
            <View style={styles.filterPills}>
              {(
                [
                  { key: 'all', label: t.earnings.filterAll },
                  { key: 'paid', label: t.earnings.filterPaid },
                  { key: 'pending', label: t.earnings.filterPending },
                ] as const
              ).map((item) => {
                const active = filter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        active && styles.filterPillTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {historyItems.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title={t.earnings.emptyHistory}
              body={t.earnings.noBalanceHint}
            />
          ) : (
            historyItems.map((app) => {
              const shift = shiftById.get(app.shiftId);
              if (!shift) return null;
              const total = (app.grossEarnings ?? 0) + (app.travelCompensation ?? 0);
              const statusText =
                app.status === 'paid'
                  ? t.schedule.statusPaid
                  : app.status === 'approved'
                    ? t.schedule.statusApproved
                    : t.schedule.statusSubmitted;

              return (
                <Pressable
                  key={app.id}
                  onPress={() => setOpenId((current) => (current === app.id ? null : app.id))}
                  style={styles.itemCard}
                >
                  <View style={styles.itemTop}>
                    <BrandLogo name={shift.companyName} size={42} />
                    <View style={styles.itemLeft}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {shift.title[state.language]}
                      </Text>
                      <Text style={styles.itemSub}>
                        {shift.companyName} · {formatShortDate(shift.dateISO, state.language)}
                      </Text>
                    </View>
                    <View style={styles.itemRight}>
                      <Text style={styles.itemTotal}>{formatEuro(total)}</Text>
                      <View
                        style={[
                          styles.statusChip,
                          app.status === 'paid' || app.status === 'approved'
                            ? styles.statusChipOk
                            : styles.statusChipWait,
                        ]}
                      >
                        <Text
                          style={[
                            styles.itemStatus,
                            app.status === 'paid' || app.status === 'approved'
                              ? styles.itemStatusOk
                              : styles.itemStatusWait,
                          ]}
                        >
                          {statusText}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {openId === app.id ? <ShiftTimeline status={app.status} t={t} variant="compact" /> : null}

                  {openId === app.id ? <View style={styles.itemBreakdown}>
                    <Text style={styles.breakText}>
                      {((app.workedMinutes ?? 0) / 60).toFixed(1)}
                      {t.common.hourShort} × {formatEuro(shift.hourlyRate)} ={' '}
                      {formatEuro(app.grossEarnings ?? 0)}
                    </Text>
                    <Text style={styles.breakText}>
                      {t.discover.travelAllowance}: {formatEuro(app.travelCompensation ?? 0)}
                    </Text>
                  </View> : null}

                  {openId === app.id && typeof app.workerRating === 'number' && (
                    <View style={styles.ratedRow}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.ratedText}>
                        {interpolate(t.schedule.ratedStars, { stars: app.workerRating })}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* DirectPay Modal */}
      <Modal
        visible={directPayOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDirectPayOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDirectPayOpen(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>{t.earnings.directPayModalTitle}</Text>
            <Text style={styles.modalBody}>{t.earnings.directPayModalBody}</Text>

            <View style={styles.dpCard}>
              <View style={styles.dpRow}>
                <Text style={styles.dpLabel}>{t.earnings.availableAmount}</Text>
                <Text style={styles.dpValue}>{formatEuro(metrics.available)}</Text>
              </View>
              <View style={styles.dpRow}>
                <Text style={styles.dpLabel}>{t.earnings.directPayFee}</Text>
                <Text style={styles.dpFee}>{formatEuro(directPayFee)}</Text>
              </View>
              <View style={styles.dpDivider} />
              <View style={styles.dpRow}>
                <Text style={styles.dpNetLabel}>{t.earnings.netPayout}</Text>
                <Text style={styles.dpNetValue}>{formatEuro(netDirectPay)}</Text>
              </View>
            </View>

            <View style={styles.ibanBox}>
              <Text style={styles.ibanLabel}>{t.earnings.destinationIban}</Text>
              <Text style={styles.ibanValue}>{state.profile.iban || '—'}</Text>
            </View>

            <View style={styles.modalFooter}>
              <PrimaryButton
                label={t.common.cancel}
                variant="outline"
                onPress={() => setDirectPayOpen(false)}
                style={styles.flex1}
              />
              <PrimaryButton
                label={t.earnings.confirmDirectPay}
                icon="wallet-outline"
                onPress={handleConfirmDirectPay}
                style={styles.flex2}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  walletCard: {
    borderRadius: 24,
    padding: 20,
    ...theme.shadow.floating,
  },
  walletTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.onDarkSubtle,
  },
  instantPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  instantPillText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  walletAmount: {
    fontSize: 38,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
    letterSpacing: -1.1,
    marginTop: 6,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 16,
    paddingVertical: 11,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  statLabel: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.onDarkSubtle,
  },
  statValue: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
    marginTop: 2,
  },
  dpWhiteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 15,
    backgroundColor: theme.colors.white,
  },
  dpWhiteBtnDisabled: {
    opacity: 0.5,
  },
  dpWhiteBtnPressed: {
    opacity: 0.9,
  },
  dpWhiteBtnText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  noBalanceHint: {
    marginTop: 10,
    fontSize: 12,
    color: theme.colors.onDarkSubtle,
    textAlign: 'center',
  },
  flowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 15,
    ...theme.shadow.soft,
  },
  instantIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instantBolt: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#1C1730',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowCopy: {
    flex: 1,
  },
  flowTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  flowSub: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  livePayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFEBF8',
    padding: 14,
  },
  livePayTitle: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#15131F' },
  livePayMeta: { marginTop: 2, fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  livePayNet: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#7C3AED' },
  livePayInstant: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#5B21B6' },
  payoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.successBg,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    borderRadius: 18,
    padding: 14,
  },
  payoutInfo: {
    flex: 1,
  },
  payoutTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  payoutMeta: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  payoutNet: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPills: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  filterPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
  },
  filterPillTextActive: {
    color: theme.colors.white,
  },
  itemCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    ...theme.shadow.card,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  itemLeft: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  itemSub: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  itemTotal: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  statusChip: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusChipOk: {
    backgroundColor: theme.colors.successBg,
  },
  statusChipWait: {
    backgroundColor: theme.colors.warningBg,
  },
  itemStatus: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  itemStatusOk: {
    color: theme.colors.success,
  },
  itemStatusWait: {
    color: theme.colors.warning,
  },
  itemBreakdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  breakText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
  },
  ratedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.warningBg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratedText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.warning,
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
    marginBottom: 16,
  },
  dpCard: {
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    marginBottom: 12,
  },
  dpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dpLabel: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
  },
  dpValue: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  dpFee: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  dpDivider: {
    height: 1,
    backgroundColor: theme.colors.primaryBorder,
  },
  dpNetLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  dpNetValue: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  ibanBox: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
  },
  ibanLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  ibanValue: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginTop: 2,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
});
