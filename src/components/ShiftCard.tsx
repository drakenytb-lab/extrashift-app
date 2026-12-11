import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SHIFT_PHOTOS } from '../data/shiftPhotos';
import { toLocalISODate } from '../data/seedShifts';
import { formatEuro, formatEuroAmount, formatShortDate, interpolate, type TranslationSchema } from '../i18n';
import { calculateDistanceKm } from '../data/dutchCities';
import { initialsFromName } from '../lib/companyMark';
import { cityCenter, distanceFromCityToPoint, distanceKmBetween } from '../lib/geo';
import { formatHoursLeft, minutesUntilShiftStart, remainingBillableHours } from '../lib/liveArrival';
import { estimateNetEarnings } from '../lib/netEstimate';
import { estimateRouteCached, type RoutePoint } from '../lib/routeDistance';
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
  distanceKmOverride,
  workerPoint,
  profileCity,
  onPress,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isLive = Boolean(shift.urgent) && shift.dateISO === toLocalISODate(new Date());
  const applied = Boolean(applicationStatus && applicationStatus !== 'cancelled') || Boolean(applicationOutcome);
  const untilStart = minutesUntilShiftStart(shift.dateISO, shift.startTime);
  const alreadyRunning = isLive && untilStart <= 0;
  const payableHours = alreadyRunning
    ? remainingBillableHours(shift.dateISO, shift.endTime)
    : shift.durationHours;
  const net = estimateNetEarnings(shift.hourlyRate, payableHours);
  const photo = shift.customPhotoUri ? { uri: shift.customPhotoUri } : SHIFT_PHOTOS[shift.photoKey];
  const straightKm = liveDistanceKm(shift, workerPoint, profileCity, distanceKmOverride);
  const roadKm = useRoadKm(isLive, shift, workerPoint, profileCity);
  const distanceKm = roadKm ?? straightKm;
  const placeName = shift.clientName?.trim() || shift.companyName;
  const companyInitials = initialsFromName(shift.companyName);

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
              initials={companyInitials}
              logoUri={shift.companyLogoUri}
              color="#FFFFFF"
              size={36}
              borderRadius={12}
              borderWidth={0}
            />
          </Pressable>
        </View>
        <View>
          {isLive ? (
            <Text style={styles.away}>
              {interpolate(t.market.kmAway, { km: distanceKm.toFixed(1).replace('.', ',') })}
            </Text>
          ) : null}
          <Text style={styles.net}>
            {interpolate(t.market.netShift, { amount: formatEuroAmount(net) })}
          </Text>
          <Text style={styles.gross}>
            {alreadyRunning
              ? interpolate(t.market.remainingGross, {
                  amount: formatEuroAmount(Math.round(shift.hourlyRate * payableHours)),
                  time: formatHoursLeft(payableHours),
                })
              : interpolate(t.market.grossUnder, { amount: formatEuro(shift.hourlyRate) })}
          </Text>
          <Pressable
            onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}
            style={styles.chip}
          >
            <Ionicons name="business-outline" size={13} color="#fff" />
            <Text style={styles.chipText} numberOfLines={1}>
              {placeName} · {shift.city}
            </Text>
          </Pressable>
          {shift.clientName?.trim() ? (
            <Text style={styles.via} numberOfLines={1}>
              {interpolate(t.market.viaCompany, { company: shift.companyName })}
            </Text>
          ) : null}
          {isLive ? (
            <Text style={styles.meta}>
              {alreadyRunning
                ? interpolate(t.market.happeningNow, { time: shift.endTime })
                : untilStart > 60
                  ? interpolate(t.market.startsAt, { time: shift.startTime })
                  : interpolate(t.market.startIn, { min: Math.max(0, untilStart) })}
            </Text>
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

function useRoadKm(
  enabled: boolean,
  shift: Shift,
  workerPoint?: RoutePoint | null,
  profileCity?: string
): number | null {
  const [km, setKm] = useState<number | null>(null);
  const origin = workerPoint ?? (profileCity ? cityCenter(profileCity) : null);
  const lat = shift.latitude;
  const lng = shift.longitude;
  useEffect(() => {
    if (!enabled || !origin || lat == null || lng == null) {
      setKm(null);
      return;
    }
    let cancel = false;
    void estimateRouteCached(origin, { lat, lng }).then((route) => {
      if (!cancel) setKm(route.distanceKm);
    });
    return () => {
      cancel = true;
    };
  }, [enabled, origin?.lat, origin?.lng, lat, lng]);
  return km;
}

function liveDistanceKm(
  shift: Shift,
  workerPoint?: { lat: number; lng: number } | null,
  profileCity?: string,
  distanceKmOverride?: number
): number {
  if (shift.latitude != null && shift.longitude != null) {
    if (workerPoint) {
      return distanceKmBetween(workerPoint.lat, workerPoint.lng, shift.latitude, shift.longitude);
    }
    if (profileCity) {
      const fromCity = distanceFromCityToPoint(profileCity, shift.latitude, shift.longitude);
      if (fromCity != null) return fromCity;
    }
  }
  if (distanceKmOverride != null && Number.isFinite(distanceKmOverride)) return distanceKmOverride;
  if (profileCity) return calculateDistanceKm(profileCity, shift.city, shift.distanceKm);
  return shift.distanceKm;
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
  away: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginBottom: 4,
  },
  net: {
    color: '#fff',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.8,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  gross: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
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
  via: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 4,
  },
  foot: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  apply: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  applyText: { color: theme.colors.ink, fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold' },
});
