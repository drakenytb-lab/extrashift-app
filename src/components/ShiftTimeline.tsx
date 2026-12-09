import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { interpolate, type TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import type { ShiftApplicationStatus } from '../types';

interface ShiftTimelineProps {
  status: ShiftApplicationStatus;
  t: TranslationSchema;
  variant?: 'detailed' | 'compact';
  workerRating?: number;
}

function getTimelineState(status: ShiftApplicationStatus): {
  completedUntil: number;
  activeStep: number;
} {
  switch (status) {
    case 'pending':
      return { completedUntil: -1, activeStep: 0 };
    case 'selected':
      return { completedUntil: 0, activeStep: 1 };
    case 'confirmed':
      return { completedUntil: 1, activeStep: 2 };
    case 'checked_in':
      return { completedUntil: 1, activeStep: 2 };
    case 'submitted':
      return { completedUntil: 2, activeStep: 3 };
    case 'approved':
      return { completedUntil: 3, activeStep: 4 };
    case 'paid':
      return { completedUntil: 4, activeStep: 4 };
    default:
      return { completedUntil: -1, activeStep: -1 };
  }
}

function getHintForStatus(status: ShiftApplicationStatus, t: TranslationSchema): string {
  switch (status) {
    case 'pending':
      return t.timeline.hintPending;
    case 'selected':
      return t.timeline.hintSelected;
    case 'confirmed':
      return t.timeline.hintConfirmed;
    case 'checked_in':
      return t.timeline.hintCheckedIn;
    case 'submitted':
      return t.timeline.hintSubmitted;
    case 'approved':
      return t.timeline.hintApproved;
    case 'paid':
      return t.timeline.hintPaid;
    default:
      return '';
  }
}

export const ShiftTimeline: React.FC<ShiftTimelineProps> = ({
  status,
  t,
  variant = 'detailed',
  workerRating,
}) => {
  if (status === 'cancelled') return null;

  const steps = [
    t.timeline.stepApplied,
    t.timeline.stepAccepted,
    t.timeline.stepHours,
    t.timeline.stepApproved,
    t.timeline.stepPaid,
  ];
  const { completedUntil, activeStep } = getTimelineState(status);
  const isPaid = status === 'paid';

  if (variant === 'compact') {
    return (
      <View style={styles.compactWrap}>
        <View style={styles.compactBarsRow}>
          {steps.map((label, idx) => {
            const done = idx <= completedUntil;
            const current = idx === activeStep;
            return (
              <View key={label} style={styles.compactStepCol}>
                <View
                  style={[
                    styles.compactBar,
                    done
                      ? isPaid
                        ? styles.compactBarSuccess
                        : styles.compactBarDone
                      : current
                        ? styles.compactBarActive
                        : styles.compactBarIdle,
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.compactLabel,
                    (done || current) && styles.compactLabelActive,
                    done && isPaid && styles.compactLabelSuccess,
                  ]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  const hint = getHintForStatus(status, t);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Ionicons name="git-commit-outline" size={18} color={theme.colors.primary} />
          <Text style={styles.cardTitle}>{t.timeline.title}</Text>
        </View>
        {typeof workerRating === 'number' && (
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={styles.ratingPillText}>
              {interpolate(t.schedule.ratedStars, { stars: workerRating })}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.stepperRow}>
        {steps.map((label, idx) => {
          const done = idx <= completedUntil;
          const active = idx === activeStep && !done;
          const isLast = idx === steps.length - 1;
          const lineFilled = idx < completedUntil || (idx === completedUntil && activeStep > idx);

          return (
            <React.Fragment key={label}>
              <View style={styles.nodeCol}>
                <View
                  style={[
                    styles.circle,
                    done
                      ? isPaid
                        ? styles.circleSuccess
                        : styles.circleDone
                      : active
                        ? styles.circleActive
                        : styles.circleIdle,
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={14} color={theme.colors.white} />
                  ) : active ? (
                    <View style={styles.innerDot} />
                  ) : (
                    <Text style={styles.stepNum}>{idx + 1}</Text>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.nodeLabel,
                    (done || active) && styles.nodeLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </View>

              {!isLast && (
                <View
                  style={[
                    styles.connector,
                    lineFilled && (isPaid ? styles.connectorSuccess : styles.connectorDone),
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {hint ? (
        <View style={[styles.hintBox, isPaid && styles.hintBoxSuccess]}>
          <Ionicons
            name={isPaid ? 'checkmark-circle' : 'information-circle-outline'}
            size={16}
            color={isPaid ? theme.colors.success : theme.colors.primaryDark}
          />
          <Text style={[styles.hintText, isPaid && styles.hintTextSuccess]}>{hint}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  compactWrap: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  compactBarsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  compactStepCol: {
    flex: 1,
    gap: 4,
    alignItems: 'center',
  },
  compactBar: {
    width: '100%',
    height: 5,
    borderRadius: 3,
  },
  compactBarDone: {
    backgroundColor: theme.colors.primary,
  },
  compactBarSuccess: {
    backgroundColor: theme.colors.success,
  },
  compactBarActive: {
    backgroundColor: theme.colors.primaryBright,
  },
  compactBarIdle: {
    backgroundColor: theme.colors.mutedSurface,
  },
  compactLabel: {
    fontSize: 9,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
  },
  compactLabelActive: {
    color: theme.colors.primaryDark,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  compactLabelSuccess: {
    color: theme.colors.success,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    gap: 14,
    ...theme.shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.warningBg,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingPillText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.warning,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  nodeCol: {
    alignItems: 'center',
    width: 52,
    gap: 6,
  },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  circleDone: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  circleSuccess: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  circleActive: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primary,
  },
  circleIdle: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border,
  },
  innerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  stepNum: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  nodeLabel: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
    textAlign: 'center',
  },
  nodeLabelActive: {
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: theme.colors.border,
    marginTop: 12,
    marginHorizontal: -4,
  },
  connectorDone: {
    backgroundColor: theme.colors.primary,
  },
  connectorSuccess: {
    backgroundColor: theme.colors.success,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hintBoxSuccess: {
    backgroundColor: theme.colors.successBg,
  },
  hintText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.primaryDark,
  },
  hintTextSuccess: {
    color: theme.colors.success,
  },
});
