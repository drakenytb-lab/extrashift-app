import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SHIFT_PHOTOS } from '../data/shiftPhotos';
import { toLocalISODate } from '../data/seedShifts';
import { estimateNetHourly } from '../config/wage';
import { formatEuro, formatShortDate, type TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import type { LanguageCode, Shift, ShiftApplication, ShiftApplicationStatus } from '../types';
import { hapticSelection } from '../utils/haptics';
import { CompanyLogo } from './CompanyLogo';
import { LiveMark } from './LiveMark';

interface ShiftCardProps {
  shift: Shift;
  language: LanguageCode;
  t: TranslationSchema;
  saved: boolean;
  applicationStatus?: ShiftApplicationStatus;
  applicationOutcome?: ShiftApplication['outcome'];
  distanceKmOverride?: number;
  hideDistance?: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}

export const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  language,
  t,
  saved,
  applicationStatus,
  applicationOutcome,
  distanceKmOverride,
  hideDistance = false,
  onPress,
  onToggleSave,
}) => {
  const estTotal = Math.round(shift.hourlyRate * shift.durationHours);
  const netHourly = estimateNetHourly(shift.hourlyRate);
  const displayDist = (distanceKmOverride ?? shift.distanceKm).toFixed(1);
  const isLive = Boolean(shift.urgent) && shift.dateISO === toLocalISODate(new Date());
  const spotsFilled = shift.spotsLeft <= 0;
  const spotsLabel = spotsFilled
    ? t.discover.crewSelected
    : shift.spotsLeft === 1
      ? `1 ${t.common.spotLeft}`
      : `${shift.spotsLeft} ${t.common.spotsLeft}`;

  const handleBookmark = () => {
    hapticSelection();
    onToggleSave();
  };

  const photoSource = shift.customPhotoUri
    ? { uri: shift.customPhotoUri }
    : SHIFT_PHOTOS[shift.photoKey];

  const statusConfig = applicationOutcome
    ? {
        label:
          applicationOutcome === 'rejected'
            ? t.market.statusDeclined
            : applicationOutcome === 'no_show'
              ? t.market.statusNoShow
              : t.market.statusCompleted,
        bg: applicationOutcome === 'completed' ? theme.colors.successBg : theme.colors.dangerBg,
        border:
          applicationOutcome === 'completed' ? theme.colors.successBorder : theme.colors.dangerBorder,
        textColor: applicationOutcome === 'completed' ? theme.colors.success : theme.colors.danger,
      }
    : applicationStatus && applicationStatus !== 'cancelled'
      ? applicationStatus === 'selected'
        ? {
            label: t.market.statusAccepted,
            bg: theme.colors.successBg,
            border: theme.colors.successBorder,
            textColor: theme.colors.success,
          }
        : applicationStatus === 'confirmed' ||
            applicationStatus === 'checked_in' ||
            applicationStatus === 'approved' ||
            applicationStatus === 'paid'
          ? {
              label: t.discover.confirmedBadge,
              bg: theme.colors.successBg,
              border: theme.colors.successBorder,
              textColor: theme.colors.success,
            }
          : {
              label: t.discover.appliedBadge,
              bg: theme.colors.secondarySurface,
              border: theme.colors.primaryBorder,
              textColor: theme.colors.primaryDark,
            }
      : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* Crisp 16:9 Edge-to-Edge Cover Photo */}
      <View style={styles.photoBox}>
        <Image source={photoSource} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <LinearGradient
          colors={['transparent', 'transparent', 'rgba(17, 24, 39, 0.28)']}
          locations={[0, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.photoOverlay}>
          <View style={styles.coverTopRow}>
            {statusConfig ? (
              <View
                style={[
                  styles.topStatusPill,
                  { backgroundColor: statusConfig.bg, borderColor: statusConfig.border },
                ]}
              >
                <Text style={[styles.topStatusText, { color: statusConfig.textColor }]}>
                  {statusConfig.label}
                </Text>
              </View>
            ) : isLive ? (
              <LiveMark label={t.market.liveWord} />
            ) : (
              <View style={styles.sectorGlassPill}>
                <Text style={styles.sectorGlassText}>{t.sectors[shift.sector]}</Text>
              </View>
            )}

            <Pressable
              onPress={handleBookmark}
              hitSlop={10}
              style={styles.bookmarkPill}
              accessibilityRole="button"
            >
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={saved ? theme.colors.primary : theme.colors.ink}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Generous Temper-Style White Body */}
      <View style={styles.body}>
        <View style={styles.headerRow}>
          <CompanyLogo
            name={shift.companyName}
            initials={shift.companyInitials}
            color={shift.companyColor}
            size={44}
            borderRadius={13}
            borderWidth={1}
            borderColor={theme.colors.border}
          />

          <View style={styles.titleCol}>
            <View style={styles.companyLineRow}>
              <Text style={styles.companyName} numberOfLines={1}>
                {shift.companyName}
              </Text>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.ratingText}>{shift.companyRating.toFixed(1)}</Text>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {shift.title[language]}
            </Text>
          </View>

          <View style={styles.rateCol}>
            <Text style={styles.rateValue}>{formatEuro(shift.hourlyRate)}</Text>
            <Text style={styles.rateUnit}>
              {t.market.grossLabel}
              {t.common.perHour}
            </Text>
            <Text style={styles.netValue}>{formatEuro(netHourly)}</Text>
            <Text style={styles.estimateTag}>
              {t.market.estimateLabel} · {t.market.netPerHour}
            </Text>
            <Text style={styles.estTotalText}>~€{estTotal}</Text>
          </View>
        </View>

        {/* Clean Date / Time / Location Chips */}
        <View style={styles.chipsRow}>
          <View style={styles.infoChip}>
            <Ionicons name="calendar-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.infoChipText}>{formatShortDate(shift.dateISO, language)}</Text>
          </View>

          <View style={styles.infoChip}>
            <Ionicons name="time-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.infoChipText}>
              {shift.startTime}–{shift.endTime}
            </Text>
          </View>

          <View style={styles.infoChip}>
            <Ionicons name="location-outline" size={13} color={theme.colors.primary} />
            <Text style={styles.infoChipText} numberOfLines={1}>
              {hideDistance ? shift.city : `${shift.city} · ${displayDist} ${t.common.km}`}
            </Text>
          </View>
        </View>

        {/* Bottom Badges & Spots Left */}
        <View style={styles.footerRow}>
          <View style={styles.footerLeftPills}>
            <View
              style={[
                styles.badgePill,
                shift.dutchRequired ? styles.dutchReqPill : styles.noDutchPill,
              ]}
            >
              <Text style={shift.dutchRequired ? styles.dutchReqText : styles.noDutchText}>
                {shift.dutchRequired ? t.discover.dutchRequired : t.discover.noDutchRequired}
              </Text>
            </View>

            {shift.directPayEligible && (
              <View style={styles.dpMiniPill}>
                <Ionicons name="wallet-outline" size={11} color={theme.colors.primaryDark} />
                <Text style={styles.dpMiniText}>{t.discover.directPay}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.spotsText, spotsFilled && styles.spotsFullText]}>
            {spotsLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    marginHorizontal: theme.spacing.lg,
    marginBottom: 16,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
    borderColor: theme.colors.primaryBorder,
  },
  photoBox: {
    width: '100%',
    aspectRatio: 16 / 9,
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
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    justifyContent: 'flex-start',
  },
  coverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectorGlassPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    ...theme.shadow.soft,
  },
  sectorGlassText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  topStatusPill: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderWidth: 1,
    ...theme.shadow.soft,
  },
  topStatusText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  bookmarkPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleCol: {
    flex: 1,
    gap: 3,
  },
  companyLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  companyName: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
    flexShrink: 1,
  },
  ratingText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  title: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.35,
    lineHeight: 22,
  },
  rateCol: {
    alignItems: 'flex-end',
    paddingLeft: 4,
  },
  rateValue: {
    fontSize: 34,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  rateUnit: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
    textAlign: 'right',
  },
  netValue: {
    marginTop: 4,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  estimateTag: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
    textAlign: 'right',
  },
  estTotalText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
    marginTop: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  infoChipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
  },
  footerLeftPills: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  badgePill: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  dutchReqPill: {
    backgroundColor: theme.colors.warningBg,
    borderColor: theme.colors.warningBorder,
  },
  dutchReqText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.warning,
  },
  noDutchPill: {
    backgroundColor: theme.colors.successBg,
    borderColor: theme.colors.successBorder,
  },
  noDutchText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.success,
  },
  dpMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  dpMiniText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  spotsText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkSecondary,
  },
  spotsFullText: {
    color: theme.colors.warning,
  },
});
