import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { formatMinutesLeft, minutesUntilShiftStart, remainingMinutes } from '../lib/liveArrival';
import { estimateNetEarnings } from '../lib/netEstimate';
import { estimateRouteCached, type RouteEstimate, type RoutePoint } from '../lib/routeDistance';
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
  const now = useMinuteClock(isLive);
  const untilStart = minutesUntilShiftStart(shift.dateISO, shift.startTime, now);
  const alreadyRunning = isLive && untilStart <= 0;
  const minutesLeft = remainingMinutes(shift.dateISO, shift.endTime, now);
  const payableHours = alreadyRunning ? minutesLeft / 60 : shift.durationHours;
  const net = estimateNetEarnings(shift.hourlyRate, payableHours);
  const grossNow = shift.hourlyRate * payableHours;
  const coverUri = shift.companyCoverUri || shift.customPhotoUri;
  const photo = coverUri ? { uri: coverUri } : SHIFT_PHOTOS[shift.photoKey];
  const straightKm = liveDistanceKm(shift, workerPoint, profileCity, distanceKmOverride);
  const route = useCardRoute(shift, workerPoint, profileCity);
  const distanceKm = route?.distanceKm ?? straightKm;
  const walkMinutes = route?.walkMinutes ?? legMinutes(distanceKm, 5);
  const bikeMinutes = route?.bikeMinutes ?? legMinutes(distanceKm, 15);
  const carMinutes = route?.carMinutes ?? legMinutes(distanceKm, 35);
  const placeName = shift.clientName?.trim() || shift.companyName;
  const companyInitials = initialsFromName(shift.companyName);
  const kmLabel = distanceKm.toFixed(1).replace('.', ',');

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
          <View style={styles.topCopy}>
            <View style={styles.statusRow}>
            {isLive ? <LiveMark compact label={t.market.liveWord} /> : null}
            <Text style={styles.meta}>
              {isLive
                ? alreadyRunning
                  ? interpolate(t.market.happeningNow, { time: shift.endTime })
                  : untilStart > 60
                    ? interpolate(t.market.startsAt, { time: shift.startTime })
                    : interpolate(t.market.startIn, { min: Math.max(0, untilStart) })
                : `${formatShortDate(shift.dateISO, language)} · ${shift.startTime}–${shift.endTime}`}
            </Text>
            </View>
          </View>
          <Pressable onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}>
            <CompanyLogo
              name={shift.companyName}
              initials={companyInitials}
              logoUri={shift.companyLogoUri}
              color="#FFFFFF"
              size={32}
              borderRadius={10}
              borderWidth={0}
              style={styles.logoBadge}
            />
          </Pressable>
        </View>
        <View>
          <Text style={styles.net}>
            {interpolate(t.market.netShift, { amount: formatEuroAmount(net) })}
          </Text>
          <Text style={styles.gross}>
            {alreadyRunning
              ? interpolate(t.market.remainingGross, {
                  amount: formatEuro(grossNow),
                  time: formatMinutesLeft(minutesLeft),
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
          <View style={styles.foot}>
            <View style={styles.travelRow}>
              <Ionicons name="walk-outline" size={13} color="#fff" />
              <Text style={styles.travelText}>{walkMinutes} {t.common.minutes}</Text>
              <Text style={styles.travelDot}>·</Text>
              <Ionicons name="bicycle-outline" size={13} color="#fff" />
              <Text style={styles.travelText}>{bikeMinutes} {t.common.minutes}</Text>
              <Text style={styles.travelDot}>·</Text>
              <Ionicons name="car-outline" size={13} color="#fff" />
              <Text style={styles.travelText}>{carMinutes} {t.common.minutes}</Text>
              <Text style={styles.travelDot}>·</Text>
              <Text style={styles.travelText}>{kmLabel} km</Text>
            </View>
            <View style={styles.apply}>
              <Text style={styles.applyText}>{applied ? t.market.cardView : t.market.cardApply}</Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

/** Updates once a minute so a running shift's pay and time-left stay current. */
function useMinuteClock(active: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    const delay = 60_000 - (Date.now() % 60_000);
    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 60_000);
    }, delay);
    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [active]);
  return now;
}

function useCardRoute(
  shift: Shift,
  workerPoint?: RoutePoint | null,
  profileCity?: string
): RouteEstimate | null {
  const [route, setRoute] = useState<RouteEstimate | null>(null);
  const origin = workerPoint ?? (profileCity ? cityCenter(profileCity) : null);
  const lat = shift.latitude;
  const lng = shift.longitude;
  useEffect(() => {
    if (!origin || lat == null || lng == null) {
      setRoute(null);
      return;
    }
    let cancel = false;
    void estimateRouteCached(origin, { lat, lng }).then((next) => {
      if (!cancel) setRoute(next);
    });
    return () => {
      cancel = true;
    };
  }, [origin?.lat, origin?.lng, lat, lng]);
  return route;
}

function legMinutes(distanceKm: number, kmh: number): number {
  return Math.max(1, Math.round((distanceKm / kmh) * 60));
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

const frost =
  Platform.OS === 'web'
    ? ({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as const)
    : {};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 4,
    borderRadius: 22,
    overflow: 'hidden',
    minHeight: 0,
    backgroundColor: '#111114',
  },
  pressed: { opacity: 0.96 },
  shade: {
    minHeight: 0,
    padding: 6,
    justifyContent: 'flex-start',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  topCopy: { flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  net: {
    color: '#fff',
    fontSize: 26,
    lineHeight: 28,
    letterSpacing: -0.6,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  gross: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    marginTop: 0,
  },
  logoBadge: { backgroundColor: '#FFFFFF' },
  meta: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginBottom: 2,
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...frost,
  },
  chipText: { color: '#fff', fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', flexShrink: 1 },
  via: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 4,
  },
  foot: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  travelRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...frost,
  },
  travelText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  travelDot: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    marginHorizontal: 1,
  },
  apply: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  applyText: { color: theme.colors.ink, fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold' },
});
