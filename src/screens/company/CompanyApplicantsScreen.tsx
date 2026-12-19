import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../../config/brand';
import { PLACEMENT_FEE_EUR } from '../../config/pricing';
import { companyOwnsShift } from '../../lib/ownership';
import { formatEuro, interpolate } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { EmptyState } from '../../components/EmptyState';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StarRatingPicker } from '../../components/StarRatingPicker';
import { WorkerAvatar } from '../../components/WorkerAvatar';
import type { RootStackParamList } from '../../navigation/types';
import { theme } from '../../theme/tokens';
import type { CompanyApplicant } from '../../types';
import { hapticSelection, hapticSuccess } from '../../utils/haptics';

type ApplicantTab = 'new' | 'crew' | 'hours';

export const CompanyApplicantsScreen: React.FC = () => {
  const stackNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    state,
    t,
    reviewCompanyApplicant,
    approveCompanyTimesheet,
    openOrCreateApplicantThread,
    settleApplicant,
  } = useApp();

  const [tab, setTab] = useState<ApplicantTab>('new');
  const [ratingTarget, setRatingTarget] = useState<CompanyApplicant | null>(null);
  const [ratingDraft, setRatingDraft] = useState(0);

  const shiftById = useMemo(
    () => new Map(state.shifts.map((s) => [s.id, s])),
    [state.shifts]
  );

  const ownedApplicants = useMemo(
    () =>
      state.companyApplicants.filter((applicant) => {
        const shift = state.shifts.find((item) => item.id === applicant.shiftId);
        return shift ? companyOwnsShift(shift, state) : false;
      }),
    [state.companyApplicants, state.shifts, state.sessionEmail, state.localAccounts]
  );

  const newApplicants = useMemo(
    () => ownedApplicants.filter((a) => a.status === 'pending'),
    [ownedApplicants]
  );

  const crewApplicants = useMemo(
    () =>
      ownedApplicants.filter(
        (a) =>
          a.status === 'accepted' ||
          a.status === 'checked_in' ||
          a.status === 'completed' ||
          a.status === 'no_show'
      ),
    [ownedApplicants]
  );

  const hoursApplicants = useMemo(
    () =>
      ownedApplicants.filter(
        (a) => a.status === 'hours_submitted' || a.status === 'hours_approved'
      ),
    [ownedApplicants]
  );

  const activeList =
    tab === 'new' ? newApplicants : tab === 'crew' ? crewApplicants : hoursApplicants;

  const tabs: Array<{ key: ApplicantTab; label: string; count: number }> = [
    { key: 'new', label: t.companyApplicants.tabNew, count: newApplicants.length },
    { key: 'crew', label: t.companyApplicants.tabConfirmed, count: crewApplicants.length },
    {
      key: 'hours',
      label: t.companyApplicants.tabHours,
      count: hoursApplicants.filter((a) => a.status === 'hours_submitted').length,
    },
  ];

  const feeFormatted = formatEuro(brandConfig.platformFeePerHour);

  const getHoursBreakdown = (item: CompanyApplicant) => {
    const shift = shiftById.get(item.shiftId);
    const hours = item.workedHours ?? 8;
    const workerPay = item.totalCost ?? Number((hours * (shift?.hourlyRate ?? 21.5)).toFixed(2));
    const platformFee = Number((hours * brandConfig.platformFeePerHour).toFixed(2));
    const companyTotal = Number((workerPay + platformFee).toFixed(2));
    return { hours, workerPay, platformFee, companyTotal };
  };

  const renderApplicantCard = ({ item }: { item: CompanyApplicant }) => {
    const shift = shiftById.get(item.shiftId);
    const isCheckedIn = item.status === 'checked_in';
    const isHoursSubmitted = item.status === 'hours_submitted';
    const isHoursApproved = item.status === 'hours_approved';
    const breakdown = getHoursBreakdown(item);

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <WorkerAvatar
            avatarUri={item.isCurrentUser ? state.profile.avatarUri : item.avatarUri}
            size={46}
            borderRadius={14}
            borderWidth={1}
            borderColor={theme.colors.border}
          />

          <View style={styles.info}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{item.flexerName}</Text>
              <Ionicons name="checkmark-circle" size={14} color={theme.colors.primary} />
            </View>
            <Text style={styles.statsLine}>
              {item.rating.toFixed(1)} ★ • {item.reliabilityScore}%{' '}
              {t.companyApplicants.showUpRate} • {item.completedShifts}{' '}
              {t.companyApplicants.shiftsDone}
            </Text>
          </View>

          {isCheckedIn && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>{t.companyApplicants.liveCheckedIn}</Text>
            </View>
          )}

          {item.status === 'accepted' && (
            <View style={styles.confirmedBadge}>
              <Text style={styles.confirmedText}>{t.companyApplicants.confirmedCrew}</Text>
            </View>
          )}

          {isHoursApproved && (
            <View style={styles.approvedBadge}>
              <Text style={styles.approvedText}>{t.companyApplicants.hoursApproved}</Text>
            </View>
          )}
        </View>

        {shift && (
          <View style={styles.shiftBanner}>
            <Ionicons name="briefcase-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.shiftTitle} numberOfLines={1}>
              {shift.title[state.language]} ({shift.startTime}–{shift.endTime})
            </Text>
          </View>
        )}

        <Text style={styles.noteText}>
          {item.localizedNote ? item.localizedNote[state.language] : item.note}
        </Text>

        {/* Languages & Certificates */}
        <View style={styles.chipsRow}>
          {item.languages.map((lang) => (
            <View key={lang} style={styles.langPill}>
              <Text style={styles.langPillText}>{lang}</Text>
            </View>
          ))}
          {item.certificates.map((cert) => (
            <View key={cert} style={styles.certPill}>
              <Text style={styles.certText}>{cert}</Text>
            </View>
          ))}
        </View>

        {item.status === 'pending' && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.companyApplicants.decline}
              variant="danger"
              compact
              onPress={() => {
                hapticSelection();
                reviewCompanyApplicant(item.id, 'declined');
              }}
              style={styles.flex1}
            />
            <PrimaryButton
              label={t.companyApplicants.accept}
              icon="checkmark"
              compact
              onPress={() => {
                hapticSuccess();
                reviewCompanyApplicant(item.id, 'accepted');
              }}
              style={styles.flex2}
            />
          </View>
        )}

        {(item.status === 'accepted' || item.status === 'checked_in') && (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={t.market.markNoShow}
              variant="danger"
              compact
              onPress={() => {
                hapticSelection();
                settleApplicant(item.id, 'no_show');
              }}
              style={styles.flex1}
            />
            <PrimaryButton
              label={t.market.markCompleted}
              icon="checkmark"
              compact
              onPress={() => {
                hapticSuccess();
                settleApplicant(item.id, 'completed');
              }}
              style={styles.flex1}
            />
          </View>
        )}

        {item.status === 'no_show' && (
          <Text style={styles.noteText}>{t.market.noShowNote}</Text>
        )}
        {item.status === 'completed' && (
          <Text style={styles.noteText}>
            {interpolate(t.market.completedNote, { fee: PLACEMENT_FEE_EUR })}
          </Text>
        )}

        {(isHoursSubmitted || isHoursApproved) && (
          <View style={styles.hoursBox}>
            <View style={styles.hoursHeaderRow}>
              <Text style={styles.hoursText}>
                {interpolate(t.companyApplicants.submittedHours, {
                  hours: breakdown.hours,
                  mins: item.breakMinutes ?? 30,
                })}
              </Text>
            </View>

            <View style={styles.costBreakdownCard}>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>{t.companyApplicants.workerPayLine}</Text>
                <Text style={styles.breakdownVal}>{formatEuro(breakdown.workerPay)}</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownFeeLabel}>
                  {interpolate(t.companyApplicants.platformFeeLine, {
                    rate: feeFormatted,
                    hours: breakdown.hours,
                  })}
                </Text>
                <Text style={styles.breakdownFeeVal}>{formatEuro(breakdown.platformFee)}</Text>
              </View>
              <View style={styles.breakdownDivider} />
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownTotalLabel}>{t.companyApplicants.companyTotalLine}</Text>
                <Text style={styles.breakdownTotalVal}>{formatEuro(breakdown.companyTotal)}</Text>
              </View>
            </View>

            {isHoursSubmitted && (
              <PrimaryButton
                label={t.companyApplicants.approveHours}
                variant="success"
                icon="star-outline"
                compact
                onPress={() => {
                  setRatingDraft(0);
                  setRatingTarget(item);
                }}
                style={styles.approveBtn}
              />
            )}
            {isHoursApproved && typeof item.companyRating === 'number' && (
              <View style={styles.ratedBadge}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.ratedBadgeText}>
                  {interpolate(t.schedule.ratedStars, { stars: item.companyRating })}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  const modalBreakdown = ratingTarget ? getHoursBreakdown(ratingTarget) : null;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.screenTitle}>{t.companyApplicants.title}</Text>
        </View>

        <View style={styles.tabsRow}>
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
        </View>
      </SafeAreaView>

      <FlatList
        data={activeList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          tab === 'hours' ? (
            <View style={styles.feeNoticeBanner}>
              <Ionicons name="information-circle" size={18} color={theme.colors.primary} />
              <Text style={styles.feeNoticeText}>
                {interpolate(t.companyApplicants.feeNoticeBanner, { fee: feeFormatted })}
              </Text>
            </View>
          ) : undefined
        }
        renderItem={renderApplicantCard}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title={t.companyApplicants.title}
            body={
              tab === 'new'
                ? t.companyApplicants.emptyNew
                : tab === 'crew'
                  ? t.companyApplicants.emptyConfirmed
                  : t.companyApplicants.emptyHours
            }
          />
        }
      />

      {/* Mandatory 1-5 Star Rating + Fee Summary Modal on Hours Approval */}
      <Modal
        visible={Boolean(ratingTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setRatingTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRatingTarget(null)} />
          {ratingTarget && modalBreakdown && (
            <View style={styles.modalSheet}>
              <View style={styles.handle} />
              <Text style={styles.modalTitle}>
                {interpolate(t.companyApplicants.rateWorkerTitle, {
                  name: ratingTarget.flexerName,
                })}
              </Text>
              <Text style={styles.modalSub}>{t.companyApplicants.rateWorkerSub}</Text>

              <View style={styles.modalBreakdownBox}>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>{t.companyApplicants.workerPayLine}</Text>
                  <Text style={styles.breakdownVal}>{formatEuro(modalBreakdown.workerPay)}</Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownFeeLabel}>
                    {interpolate(t.companyApplicants.platformFeeLine, {
                      rate: feeFormatted,
                      hours: modalBreakdown.hours,
                    })}
                  </Text>
                  <Text style={styles.breakdownFeeVal}>{formatEuro(modalBreakdown.platformFee)}</Text>
                </View>
                <View style={styles.breakdownDivider} />
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownTotalLabel}>
                    {t.companyApplicants.companyTotalLine}
                  </Text>
                  <Text style={styles.breakdownTotalVal}>
                    {formatEuro(modalBreakdown.companyTotal)}
                  </Text>
                </View>
              </View>

              <View style={styles.modalStarsWrap}>
                <StarRatingPicker
                  value={ratingDraft}
                  onChange={setRatingDraft}
                  size={38}
                />
              </View>

              <View style={styles.modalFooter}>
                <PrimaryButton
                  label={t.common.cancel}
                  variant="outline"
                  onPress={() => setRatingTarget(null)}
                  style={styles.flex1}
                />
                <PrimaryButton
                  label={t.companyApplicants.confirmApproveBtn}
                  variant="success"
                  disabled={ratingDraft < 1}
                  onPress={() => {
                    if (ratingDraft < 1) return;
                    hapticSuccess();
                    approveCompanyTimesheet(ratingTarget.id, ratingDraft);
                    setRatingTarget(null);
                  }}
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
    fontSize: 23,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.5,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingVertical: 9,
  },
  segTabActive: {
    backgroundColor: theme.colors.primary,
  },
  segLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  segLabelActive: {
    color: theme.colors.white,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  segBadge: {
    minWidth: 19,
    height: 19,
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
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
  },
  segBadgeTextActive: {
    color: theme.colors.white,
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: 130,
    gap: 14,
  },
  feeNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 16,
    padding: 13,
  },
  feeNoticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 12,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  name: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  statsLine: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.successBg,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    borderRadius: 11,
    borderCurve: 'continuous',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.success,
  },
  liveBadgeText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  confirmedBadge: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  confirmedText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  approvedBadge: {
    backgroundColor: theme.colors.successBg,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  approvedText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  shiftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  shiftTitle: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.inkSecondary,
    marginBottom: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  langPill: {
    backgroundColor: theme.colors.ink,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  langPillText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  certPill: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  certText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  hoursBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
    gap: 10,
  },
  hoursHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hoursText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  costBreakdownCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  breakdownLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkSecondary,
  },
  breakdownVal: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  breakdownFeeLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  breakdownFeeVal: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 2,
  },
  breakdownTotalLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  breakdownTotalVal: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  approveBtn: {
    width: '100%',
  },
  ratedBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.warningBg,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  ratedBadgeText: {
    fontSize: 12,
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
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
    gap: 12,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 19,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  modalSub: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
  },
  modalBreakdownBox: {
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 16,
    padding: 13,
    gap: 6,
  },
  modalStarsWrap: {
    paddingVertical: 6,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
});
