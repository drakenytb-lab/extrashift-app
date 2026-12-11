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
import { formatDuration, formatMinutesLeft, minutesUntilShiftStart, remainingMinutes } from '../lib/liveArrival';
import { estimateNetEarnings } from '../lib/netEstimate';
import {
  estimateRouteCached,
  getRememberedWorkerPoint,
  rememberWorkerPoint,
  type RouteEstimate,
  type RoutePoint,
} from '../lib/routeDistance';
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
  const walk = route?.walk ?? leg(straightKm, 5);
  const bike = route?.bike ?? leg(straightKm, 15);
  const car = route?.car ?? leg(straightKm, 35);
  const canStartMin = Math.max(0, untilStart, car.minutes);
  const placeName = shift.clientName?.trim() || shift.companyName;
  const companyInitials = initialsFromName(shift.companyName);
  const role = shortRole(shift.title[language] || shift.title.en);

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
                ? interpolate(t.market.canStart, { when: formatDuration(canStartMin), time: shift.endTime })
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
          <Text style={styles.role} numberOfLines={1}>
            {role}
          </Text>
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
            <View style={styles.viaRow}>
              {shift.viaLogoUri || shift.companyLogoUri ? (
                <Image
                  source={{ uri: shift.viaLogoUri || shift.companyLogoUri }}
                  style={styles.viaLogo}
                  resizeMode="contain"
                />
              ) : null}
              <Text style={styles.via} numberOfLines={1}>
                {interpolate(t.market.viaCompany, { company: shift.companyName })}
              </Text>
            </View>
          ) : null}
          <View style={styles.foot}>
            <View style={styles.travelRow}>
              {shownModes(walk, bike, car).map((mode) => (
                <Text key={mode.icon} style={styles.travelText} numberOfLines={1}>
                  {mode.icon} {formatDuration(mode.minutes)} · {kmText(mode.distanceKm)} km
                </Text>
              ))}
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

/** Uses a location only when permission was already granted. LIVE is what asks for it. */
function useGrantedLocation(): RoutePoint | null {
  const [point, setPoint] = useState<RoutePoint | null>(getRememberedWorkerPoint());
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    let cancel = false;
    const read = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (cancel) return;
          const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          rememberWorkerPoint(next);
          setPoint(next);
        },
        () => {},
        { enableHighAccuracy: false, maximumAge: 120000, timeout: 4000 }
      );
    };
    if (!navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (!cancel && status.state === 'granted') read();
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, []);
  return point;
}

function useCardRoute(
  shift: Shift,
  workerPoint?: RoutePoint | null,
  profileCity?: string
): RouteEstimate | null {
  const [route, setRoute] = useState<RouteEstimate | null>(null);
  const granted = useGrantedLocation();
  const origin = workerPoint ?? granted ?? (profileCity ? cityCenter(profileCity) : null);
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

function leg(distanceKm: number, kmh: number): { minutes: number; distanceKm: number } {
  return { distanceKm, minutes: Math.max(1, Math.round((distanceKm / kmh) * 60)) };
}

function kmText(distanceKm: number): string {
  return distanceKm.toFixed(1).replace('.', ',');
}

function shownModes(
  walk: { minutes: number; distanceKm: number },
  bike: { minutes: number; distanceKm: number },
  car: { minutes: number; distanceKm: number }
) {
  const modes: Array<{ icon: string; minutes: number; distanceKm: number }> = [];
  if (walk.minutes <= 60) modes.push({ icon: '🚶', ...walk });
  if (bike.minutes <= 120) modes.push({ icon: '🚲', ...bike });
  modes.push({ icon: '🚗', ...car });
  return modes;
}

function shortRole(title: string): string {
  return title.trim().split(/\s+/).filter(Boolean).slice(0, 3).join(' ');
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
    marginBottom: 10,
    borderRadius: 22,
    overflow: 'hidden',
    minHeight: 0,
    backgroundColor: '#111114',
  },
  pressed: { opacity: 0.96 },
  shade: {
    minHeight: 0,
    padding: 12,
    justifyContent: 'flex-start',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  topCopy: { flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  role: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 8,
    marginBottom: 2,
  },
  net: {
    color: '#fff',
    fontSize: 26,
    lineHeight: 32,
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
  viaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  viaLogo: { width: 78, height: 14 },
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
    flexWrap: 'nowrap',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: 4,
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
    fontSize: 9,
    flexShrink: 1,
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
