import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SHIFT_PHOTOS } from '../data/shiftPhotos';
import { toLocalISODate } from '../data/seedShifts';
import { formatEuro, formatShortDate, interpolate, type TranslationSchema } from '../i18n';
import { distanceFromCityToPoint, distanceKmBetween } from '../lib/geo';
import { approximateTravelMinutes, minutesUntilShiftStart, minutesUntilYouCanStart } from '../lib/liveArrival';
import { estimateNetEarnings } from '../lib/netEstimate';
import { theme } from '../theme/tokens';
import type { LanguageCode, Shift, ShiftApplication, ShiftApplicationStatus } from '../types';
import type { RootStackParamList } from '../navigation/types';
import { CompanyLogo } from './CompanyLogo';
import { LiveMark } from './LiveMark';

/** Full-bleed photo card (design C). */
const fullBleedCover = true;

interface ShiftCardProps {
  shift: Shift;
  language: LanguageCode;
  t: TranslationSchema;
  saved: boolean;
  applicationStatus?: ShiftApplicationStatus;
  applicationOutcome?: ShiftApplication['outcome'];
  distanceKmOverride?: number;
  hideDistance?: boolean;
  /** Device location. Only the LIVE tab should pass this. */
  workerPoint?: { lat: number; lng: number } | null;
  /** Used when the device location is missing. */
  profileCity?: string;
  onPress: () => void;
  onToggleSave: () => void;
}

export const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  language,
  t,
  applicationStatus,
  applicationOutcome,
  workerPoint,
  profileCity,
  onPress,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isLive = Boolean(shift.urgent) && shift.dateISO === toLocalISODate(new Date());
  const applied = Boolean(applicationStatus && applicationStatus !== 'cancelled') || Boolean(applicationOutcome);
  const net = estimateNetEarnings(shift.hourlyRate, shift.durationHours);
  const photo = shift.customPhotoUri ? { uri: shift.customPhotoUri } : SHIFT_PHOTOS[shift.photoKey];

  const distanceKm = liveDistanceKm(shift, workerPoint, profileCity);
  const travelMinutes = distanceKm == null ? null : approximateTravelMinutes(distanceKm);
  const startIn = minutesUntilYouCanStart(
    minutesUntilShiftStart(shift.dateISO, shift.startTime),
    travelMinutes
  );

  void fullBleedCover;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(17,17,20,0.12)', 'rgba(17,17,20,0.82)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.shade}>
        <View style={styles.top}>
          {isLive ? <LiveMark compact label={t.market.liveWord} /> : <View />}
          <Pressable onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}>
            <CompanyLogo
              name={shift.companyName}
              initials={shift.companyInitials}
              color="#FFFFFF"
              size={36}
              borderRadius={12}
              borderWidth={0}
            />
          </Pressable>
        </View>
        <View>
          <Text style={styles.net} accessibilityHint={t.market.estimateFoot}>
            {interpolate(t.market.netShift, { amount: formatEuro(net) })}
          </Text>
          <Text style={styles.gross}>
            {interpolate(t.market.grossUnder, { amount: formatEuro(shift.hourlyRate) })}
          </Text>
          <Text style={styles.estimate}>{t.market.estimateFoot}</Text>
          <Pressable
            onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}
            style={styles.chip}
          >
            <Ionicons name="business-outline" size={13} color="#fff" />
            <Text style={styles.chipText} numberOfLines={1}>
              {shift.companyName} · {shift.city}
            </Text>
          </Pressable>
          {isLive ? (
            <>
              <Text style={styles.meta}>{interpolate(t.market.startIn, { min: startIn })}</Text>
              {distanceKm != null && travelMinutes != null ? (
                <Text style={styles.meta}>
                  {interpolate(t.market.travelApprox, { km: distanceKm.toFixed(0), min: travelMinutes })}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.meta}>
              {formatShortDate(shift.dateISO, language)} · {shift.startTime}–{shift.endTime}
            </Text>
          )}
          <View style={styles.foot}>
            <View style={styles.apply}>
              <Text style={styles.applyText}>{applied ? t.market.cardView : t.market.cardApply}</Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

function liveDistanceKm(
  shift: Shift,
  workerPoint?: { lat: number; lng: number } | null,
  profileCity?: string
): number | null {
  if (shift.latitude == null || shift.longitude == null) return null;
  if (workerPoint) return distanceKmBetween(workerPoint.lat, workerPoint.lng, shift.latitude, shift.longitude);
  if (profileCity) return distanceFromCityToPoint(profileCity, shift.latitude, shift.longitude);
  return null;
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 22,
    overflow: 'hidden',
    minHeight: 168,
    backgroundColor: '#111114',
  },
  pressed: { opacity: 0.96 },
  shade: {
    minHeight: 168,
    padding: 12,
    justifyContent: 'space-between',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  net: {
    color: '#fff',
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -1,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  gross: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 2,
  },
  estimate: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 2,
  },
  meta: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    marginTop: 4,
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { color: '#fff', fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', flexShrink: 1 },
  foot: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  apply: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  applyText: { color: theme.colors.ink, fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold' },
});
