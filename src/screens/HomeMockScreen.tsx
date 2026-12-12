import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedViewBase from '@react-native-masked-view/masked-view';

const MaskedView = MaskedViewBase as React.ComponentType<{
  maskElement: React.ReactElement;
  style?: object;
  children?: React.ReactNode;
}>;
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinear,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toLocalISODate } from '../data/seedShifts';
import { isDemoMode } from '../lib/supabaseClient';
import { shiftsForWorkerBrowse } from '../lib/ownership';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppContext';
import type { LanguageCode, Shift } from '../types';
import { ScheduleScreen } from './ScheduleScreen';
import { ShiftsScreen } from './ShiftsScreen';
import {
  amsterdamClock,
  computeLivePay,
  demoLiveCards,
  endsInLabel,
  formatDuration,
  formatEuro,
  formatHM,
  formatHoursLabel,
  type LiveCardInput,
} from '../components/home/livePay';

const ES_LOGO = require('../../assets/es-logo.png');
const POSTNL_COVER = require('../../assets/postnl-cover-hd.png');
const POSTNL_LOGO = require('../../assets/postnl-logo.png');

const GRADIENT = ['#AB5FFD', '#7A2CF5', '#6221DD', '#3A1699'] as const;
const GRADIENT_LOCATIONS = [0, 0.4, 0.7, 1] as const;
/** CSS linear-gradient(160deg) mapped into the view box. */
const GRADIENT_START = { x: 0.33, y: 0.03 };
const GRADIENT_END = { x: 0.67, y: 0.97 };

type BoardTab = 'live' | 'asap' | 'full';

const WORD = {
  fontFamily: 'Poppins_800ExtraBold_Italic',
  fontSize: 25,
  lineHeight: 36,
  letterSpacing: -0.5,
} as const;

function GradientShift() {
  if (Platform.OS === 'web') {
    return (
      <Text
        style={[
          WORD,
          styles.shiftMask,
          {
            color: 'transparent',
            backgroundImage:
              'linear-gradient(160deg,#AB5FFD 0%,#7A2CF5 40%,#6221DD 70%,#3A1699 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
          } as object,
        ]}
      >
        Shift
      </Text>
    );
  }
  return (
    <MaskedView style={styles.shiftMask} maskElement={<Text style={WORD}>Shift</Text>}>
      <LinearGradient
        colors={GRADIENT}
        locations={GRADIENT_LOCATIONS}
        start={GRADIENT_START}
        end={GRADIENT_END}
      >
        <Text style={[WORD, styles.wordHidden]}>Shift</Text>
      </LinearGradient>
    </MaskedView>
  );
}

function minutesNow(): number {
  return amsterdamClock().minutes;
}

function secondsNow(): number {
  return amsterdamClock().seconds;
}

function distanceLabel(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

function fromShift(shift: Shift, language: LanguageCode): LiveCardInput {
  const km = Math.max(shift.distanceKm, 0.4);
  const name = shift.companyName;
  const variant = /postnl/i.test(name) ? 'postnl' : /mcdonald/i.test(name) ? 'mcdonalds' : 'plain';
  return {
    id: shift.id,
    shiftId: shift.id,
    title: shift.title[language],
    company: name,
    city: shift.city,
    distanceKm: km,
    rate: shift.hourlyRate,
    netRatio: 0.68,
    teamStart: shift.startTime,
    end: shift.endTime,
    walkMin: Math.max(1, Math.round(km * 12)),
    bikeMin: Math.max(1, Math.round(km * 3)),
    carMin: Math.max(1, Math.round(km * 0.77)),
    breakMin: shift.breakMinutes || 30,
    eor: name,
    variant,
  };
}

export const HomeInboxScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <View style={styles.inbox}>
      <Pressable onPress={() => navigation.goBack()} style={styles.inboxBack} accessibilityRole="button">
        <Text style={styles.inboxBackText}>Back</Text>
      </Pressable>
      <Text style={styles.inboxTitle}>No messages yet</Text>
    </View>
  );
};

export const HomeMockScreen: React.FC<{
  showFind?: boolean;
  showBooked?: boolean;
}> = ({ showFind, showBooked }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { state } = useApp();
  const [tab, setTab] = useState<BoardTab>('live');
  const [sheet, setSheet] = useState<LiveCardInput | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const pulse = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    const id = setInterval(() => setClock(Date.now()), 1000);
    return () => {
      loop.stop();
      clearInterval(id);
    };
  }, [pulse]);

  const liveCards = useMemo(() => {
    const today = toLocalISODate(new Date());
    const real = shiftsForWorkerBrowse(state.shifts, isDemoMode).filter(
      (shift) => shift.urgent && shift.dateISO === today && shift.spotsLeft > 0
    );
    if (real.length === 0) return demoLiveCards(amsterdamClock().minutes);
    return real.map((shift) => fromShift(shift, state.language));
  }, [state.shifts, state.language]);

  const nowMin = minutesNow();
  const nowSec = secondsNow();
  const dy = insets.top > 20 ? insets.top - 54 : 0;

  if (showFind) return <ShiftsScreen />;
  if (showBooked) return <ScheduleScreen />;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#C9B2FF', '#EFE8FF', '#FFFFFF']}
        locations={[0, 0.42, 0.72]}
        start={{ x: 0.82, y: 0 }}
        end={{ x: 0.2, y: 0.55 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.logoRow, { top: 62 + dy }]}>
        <Image source={ES_LOGO} style={styles.logoImg} resizeMode="contain" />
        <Text style={styles.extraWord}>Extra</Text>
        <GradientShift />
      </View>

      <Pressable
        onPress={() => navigation.navigate('HomeInbox')}
        style={[styles.bell, styles.chatBtn, { top: 56 + dy }]}
        accessibilityRole="button"
        accessibilityLabel="Chat"
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9L5.5 19.2V16H7.5A2.5 2.5 0 0 1 5 13.5z"
            stroke="#15131F"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={9} cy={10.2} r={0.9} fill="#15131F" />
          <Circle cx={12} cy={10.2} r={0.9} fill="#15131F" />
          <Circle cx={15} cy={10.2} r={0.9} fill="#15131F" />
        </Svg>
      </Pressable>

      <View style={[styles.bell, { top: 56 + dy }]}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"
            stroke="#15131F"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d="M10 21h4" stroke="#15131F" strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
        <View style={styles.bellDot} />
      </View>

      <View style={[styles.toggle, { top: 112 + dy }]}>
        <Pressable style={[styles.seg, styles.segOn]} onPress={() => setTab('live')}>
          <Text style={styles.emoji}>🔴</Text>
          <Text style={styles.segOnText}>LIVE</Text>
        </Pressable>
        <Pressable style={styles.seg} onPress={() => setTab('asap')}>
          <Text style={styles.emoji}>⚡</Text>
          <Text style={styles.segText}>ASAP</Text>
        </Pressable>
        <Pressable style={styles.seg} onPress={() => setTab('full')}>
          <Text style={styles.emoji}>🏢</Text>
          <Text style={styles.segText}>Full-Time</Text>
        </Pressable>
      </View>

      <View style={[styles.liveRow, { top: 174 + dy }]}>
        <View style={styles.liveLeft}>
          <Text style={styles.liveTitle}>
            Live now<Text style={styles.liveCount}>{liveCards.length}</Text>
          </Text>
          <View style={styles.locPill}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"
                stroke="#7C3AED"
                strokeWidth={2}
              />
              <Circle cx={12} cy={9.5} r={2.4} stroke="#7C3AED" strokeWidth={2} />
            </Svg>
            <Text style={styles.locPillText}>Tilburg · 50 km</Text>
          </View>
        </View>
        <View style={styles.filterBtn}>
          <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
            <Path d="M3 7h9M17 7h4M3 17h3M11 17h10" stroke="#15131F" strokeWidth={1.8} strokeLinecap="round" />
            <Circle cx={14.5} cy={7} r={2.4} stroke="#15131F" strokeWidth={1.8} />
            <Circle cx={8.5} cy={17} r={2.4} stroke="#15131F" strokeWidth={1.8} />
          </Svg>
          <View style={styles.filterSearch}>
            <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
              <Circle cx={10.5} cy={10.5} r={6} stroke="#7C3AED" strokeWidth={2.6} />
              <Path d="M15 15l5 5" stroke="#7C3AED" strokeWidth={2.6} strokeLinecap="round" />
            </Svg>
          </View>
        </View>
      </View>

      <View style={[styles.info, { top: 228 + dy }]}>
        <View style={styles.infoIcon}>
          <Svg width={25} height={25} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 3l7 2.8v5.4c0 4.6-3 8.1-7 9.8-4-1.7-7-5.2-7-9.8V5.8z"
              stroke="#7C3AED"
              strokeWidth={1.9}
              strokeLinejoin="round"
            />
            <Path d="M9 12l2.2 2.2L15.5 10" stroke="#7C3AED" strokeWidth={1.9} strokeLinecap="round" />
          </Svg>
        </View>
        <View style={styles.infoText}>
          <Text style={styles.infoTitle} numberOfLines={1}>
            Every shift comes with a contract
          </Text>
          <Text style={styles.infoSub} numberOfLines={1}>
            Safe pay, taxes and insurance included.
          </Text>
        </View>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M9 5l7 7-7 7" stroke="#7C3AED" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>

      {liveCards.slice(0, 2).map((card, index) => (
        <LiveCardView
          key={card.id}
          card={card}
          top={(index === 0 ? 316 : 580) + dy}
          nowMin={nowMin}
          nowSec={nowSec}
          pulse={pulse}
          onInfo={() => setSheet(card)}
          onContract={() => {
            if (card.shiftId) navigation.navigate('ShiftDetail', { shiftId: card.shiftId });
          }}
        />
      ))}

      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', '#FFFFFF']}
        locations={[0, 0.8]}
        style={styles.fade}
      />

      <PaySheet
        card={sheet}
        nowMin={nowMin}
        visible={sheet != null}
        onClose={() => setSheet(null)}
      />
    </View>
  );
};

const LiveCardView: React.FC<{
  card: LiveCardInput;
  top: number;
  nowMin: number;
  nowSec: number;
  pulse: Animated.Value;
  onInfo: () => void;
  onContract: () => void;
}> = ({ card, top, nowMin, nowSec, pulse, onInfo, onContract }) => {
  const pay = computeLivePay(card, nowMin, nowSec);
  const ring = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const place = [card.company, card.city, card.via ? `via ${card.via}` : null, distanceLabel(card.distanceKm)]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.card, { top }, card.variant === 'mcdonalds' && styles.cardMc]}>
      {card.variant === 'postnl' ? (
        <>
          <Image source={POSTNL_COVER} style={styles.cover} resizeMode="stretch" />
          <Svg style={styles.cover} width={350} height={250} pointerEvents="none">
            <Defs>
              <RadialGradient id="postnlVig" cx="50%" cy="50%" rx="70%" ry="60%">
                <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                <Stop offset="1" stopColor="#000000" stopOpacity="0.25" />
              </RadialGradient>
              <SvgLinear id="postnlLin" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity="0.42" />
                <Stop offset="0.35" stopColor="#000000" stopOpacity="0.38" />
                <Stop offset="0.7" stopColor="#000000" stopOpacity="0.62" />
                <Stop offset="1" stopColor="#000000" stopOpacity="0.82" />
              </SvgLinear>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#postnlVig)" />
            <Rect width="100%" height="100%" fill="url(#postnlLin)" />
          </Svg>
        </>
      ) : (
        <Svg style={styles.arches} width={150} height={150} viewBox="0 0 150 150">
          <Path
            d="M8 142 C8 60 20 10 45 10 C62 10 70 40 75 80 C80 40 88 10 105 10 C130 10 142 60 142 142 L120 142 C120 80 114 40 106 40 C100 40 96 70 94 142 L56 142 C54 70 50 40 44 40 C36 40 30 80 30 142z"
            fill="rgba(255,199,44,0.55)"
          />
        </Svg>
      )}

      <View style={styles.liveBadge}>
        <View style={styles.liveDotWrap}>
          <Animated.View style={[styles.liveHalo, { opacity: ringOpacity, transform: [{ scale: ring }] }]} />
          <View style={styles.liveDot} />
        </View>
        <Text style={styles.liveBadgeText}>
          LIVE · {endsInLabel(pay.remainMin)} <Text style={styles.emojiSm}>🤑</Text>
        </Text>
      </View>

      <View style={[styles.hoursPill, card.variant === 'postnl' ? { left: 210.5 } : { left: 212.5 }]}>
        <Text style={styles.hoursText}>
          ({card.teamStart} – {card.end})
        </Text>
      </View>
      <View style={[styles.progressTrack, card.variant === 'postnl' ? { width: 265 } : { width: 266 }]}>
        <View style={[styles.progressFill, { width: `${Math.round(pay.progress * 1000) / 10}%` }]} />
      </View>

      <View style={[styles.badge, card.variant === 'mcdonalds' && styles.badgeMc]}>
        {card.variant === 'postnl' ? (
          <Image source={POSTNL_LOGO} style={styles.badgeImg} resizeMode="contain" />
        ) : (
          <Svg width={42} height={42} viewBox="0 0 42 42">
            <Path
              d="M6 36C6 18 9 7 15 7c3 0 4.5 6 6 13 1.5-7 3-13 6-13 6 0 9 11 9 29h-5c0-13-1.5-20-3.2-20-1.2 0-2.3 6-2.8 20h-6c-.5-14-1.6-20-2.8-20C11.5 16 10 23 10 36z"
              fill="#FFC72C"
            />
          </Svg>
        )}
      </View>

      <Text style={styles.role} numberOfLines={1}>
        {card.title}
      </Text>
      <Text style={styles.net}>€{pay.net} net</Text>
      <View style={styles.instantRow}>
        <Text style={styles.instantEmoji}>⚡</Text>
        <Text style={styles.instantText}>€{pay.instant} instant after shift</Text>
      </View>
      <View style={styles.grossRow}>
        <Pressable onPress={onInfo} style={styles.grossLeft} hitSlop={8}>
          <Text style={styles.grossText}>{formatEuro(pay.gross)} gross</Text>
          <Svg width={13} height={13} viewBox="0 0 16 16">
            <Circle cx={8} cy={8} r={6.6} stroke="#fff" strokeWidth={1.5} fill="none" />
            <Path d="M8 7.3v3.9" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
            <Circle cx={8} cy={4.9} r={0.95} fill="#fff" />
          </Svg>
        </Pressable>
        <View style={styles.arrive}>
          <Text style={styles.arriveEmoji}>{pay.emoji}</Text>
          <Text style={styles.arriveText}>
            Arrive at <Text style={styles.arriveTime}>{formatHM(pay.arriveMin)}</Text>
          </Text>
        </View>
      </View>
      <View style={[styles.place, card.variant === 'postnl' && styles.placeWide]}>
        <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"
            stroke="#fff"
            strokeWidth={1.8}
          />
          <Circle cx={12} cy={9.5} r={2.5} stroke="#fff" strokeWidth={1.8} />
        </Svg>
        <Text style={[styles.placeText, card.variant === 'postnl' && styles.placeTight]} numberOfLines={1}>
          {place}
        </Text>
      </View>
      <View style={styles.travelRow}>
        <TravelChip emoji="🚶" label={formatDuration(card.walkMin)} />
        <TravelChip emoji="🚲" label={formatDuration(card.bikeMin)} />
        <TravelChip emoji="🚗" label={formatDuration(card.carMin)} />
      </View>
      <Pressable onPress={onContract} style={styles.contract}>
        <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
          <Path d="M7 3h7l4 4v14H7z" stroke="#fff" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M14 3v4h4M10 12h5M10 16h5" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </Svg>
        <Text style={styles.contractText}>Contract</Text>
      </Pressable>
    </View>
  );
};

function TravelChip({ emoji, label }: { emoji: string; label: string }) {
  return (
    <View style={styles.travelChip}>
      <Text style={styles.travelEmoji}>{emoji}</Text>
      <Text style={styles.travelText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function PaySheet({
  card,
  nowMin,
  visible,
  onClose,
}: {
  card: LiveCardInput | null;
  nowMin: number;
  visible: boolean;
  onClose: () => void;
}) {
  if (!card) return null;
  const pay = computeLivePay(card, nowMin);
  const rows: Array<{ label: string; sub?: string; value: string; kind?: 'net' | 'instant' }> = [
    { label: 'Hourly rate', sub: `Gross, set by ${card.company}`, value: `${formatEuro(pay.rate)} / h` },
    {
      label: 'Hours',
      sub: `${formatHM(pay.paidStartMin)} – ${formatHM(pay.endMin)}`,
      value: formatHoursLabel(pay.hours),
    },
    { label: `Break · ${card.breakMin} min · paid`, sub: `set by ${card.company}`, value: 'Paid' },
    {
      label: 'Gross pay',
      sub: `${formatEuro(pay.rate)} × ${String(pay.hours).replace('.', ',')} h`,
      value: formatEuro(pay.gross),
    },
    {
      label: 'Holiday pay 8% (vakantiegeld)',
      sub: `Included in the gross pay · ${formatEuro(pay.holiday)}`,
      value: 'Included',
    },
    { label: 'Estimated wage tax (loonheffing)', sub: '& deductions', value: `− ${formatEuro(pay.tax)}` },
    { label: 'Estimated net', value: formatEuro(pay.net, 2).replace(',00', ',00'), kind: 'net' },
    {
      label: 'Paid instantly after shift (90%)',
      sub: 'Wage advance (voorschot op loon), from employer escrow',
      value: formatEuro(pay.instant, 2),
      kind: 'instant',
    },
    { label: 'Rest on your payslip', value: formatEuro(pay.rest) },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.dim} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.grab} />
        <View style={styles.sheetHead}>
          <View style={styles.sheetLogo}>
            {card.variant === 'postnl' ? (
              <Image source={POSTNL_LOGO} style={styles.sheetLogoImg} resizeMode="contain" />
            ) : (
              <Svg width={28} height={28} viewBox="0 0 42 42">
                <Path
                  d="M6 36C6 18 9 7 15 7c3 0 4.5 6 6 13 1.5-7 3-13 6-13 6 0 9 11 9 29h-5c0-13-1.5-20-3.2-20-1.2 0-2.3 6-2.8 20h-6c-.5-14-1.6-20-2.8-20C11.5 16 10 23 10 36z"
                  fill="#FFC72C"
                />
              </Svg>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle}>Pay details</Text>
            <Text style={styles.sheetSub}>
              {card.title} · {card.company} · {card.city}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.sheetClose}>
            <Text style={styles.sheetCloseText}>×</Text>
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
          <View style={styles.rows}>
            {rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, row.kind === 'net' && styles.rowStrong]}>
                    {row.kind === 'instant' ? `⚡ ${row.label}` : row.label}
                  </Text>
                  {row.sub ? <Text style={styles.rowSub}>{row.sub}</Text> : null}
                </View>
                <Text
                  style={[
                    styles.rowValue,
                    row.kind === 'net' && styles.rowNet,
                    row.kind === 'instant' && styles.rowInstant,
                  ]}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Rect x={4} y={10} width={16} height={10} rx={2.5} stroke="#7C3AED" strokeWidth={2} />
                <Path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#7C3AED" strokeWidth={2} />
              </Svg>
            </View>
            <Text style={styles.noteText}>
              Employer pre-funded this shift in escrow (held by our payment provider)
            </Text>
          </View>
          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M7 3h7l4 4v14H7z" stroke="#7C3AED" strokeWidth={2} />
                <Path d="M14 3v4h4M10 12h5M10 16h5" stroke="#7C3AED" strokeWidth={2} />
              </Svg>
            </View>
            <Text style={styles.noteText}>Employer of record: {card.eor}</Text>
          </View>
          <Text style={styles.disclaimer}>Estimate. Final amounts on your payslip.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inbox: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  inboxBack: { position: 'absolute', top: 56, left: 22 },
  inboxBackText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#15131F' },
  inboxTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, color: '#15131F' },
  root: { flex: 1, backgroundColor: '#fff' },
  logoRow: {
    position: 'absolute',
    left: 22,
    height: 36,
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  logoImg: { width: 28.4, height: 18, marginRight: 8 },
  extraWord: { ...WORD, color: '#15131F' },
  shiftMask: { marginLeft: 6 },
  wordHidden: { opacity: 0 },
  chatBtn: { right: 72 },
  bell: {
    position: 'absolute',
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15131F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 11,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#7C3AED',
    borderWidth: 2,
    borderColor: '#fff',
  },
  toggle: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 4,
    shadowColor: '#15131F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#EFEBF8',
  },
  seg: { flex: 1, borderRadius: 19, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: '#15131F' },
  segText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#15131F' },
  segOnText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#fff' },
  emoji: { fontSize: 14, marginRight: 6 },
  emojiSm: { fontSize: 15 },
  liveRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  liveTitle: { fontFamily: 'Poppins_700Bold', fontSize: 17, letterSpacing: -0.2, color: '#15131F' },
  liveCount: {
    color: '#7C3AED',
    fontFamily: 'Poppins_700Bold',
    fontSize: 17,
    marginLeft: 6,
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 30,
    paddingLeft: 9,
    paddingRight: 11,
    borderRadius: 15,
    backgroundColor: '#F4F0FE',
  },
  locPillText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12.5, color: '#5B21B6' },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEBF8',
    shadowColor: '#15131F',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  filterSearch: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
  },
  info: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
    shadowColor: '#15131F',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { flex: 1 },
  infoTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, letterSpacing: -0.2, color: '#15131F' },
  infoSub: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#8A8799', marginTop: 3 },
  card: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 250,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F56900',
    shadowColor: '#15131F',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardMc: { backgroundColor: '#C8000A' },
  cover: { position: 'absolute', left: 0, top: 0, width: 350, height: 250 },
  arches: { position: 'absolute', left: 150, top: 64 },
  liveBadge: {
    position: 'absolute',
    top: 14,
    left: 16,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#15131F',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingLeft: 9,
    paddingRight: 10,
  },
  liveDotWrap: { width: 8, height: 8, marginRight: 6, alignItems: 'center', justifyContent: 'center' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  liveHalo: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  liveBadgeText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12.5, letterSpacing: 0.3 },
  hoursPill: {
    position: 'absolute',
    top: 16,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  hoursText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: -0.2 },
  progressTrack: {
    position: 'absolute',
    top: 49,
    left: 16,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeMc: { backgroundColor: '#DA0F0F' },
  badgeImg: { width: 38, height: 38 },
  role: {
    position: 'absolute',
    top: 64,
    left: 16,
    right: 70,
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 30,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  net: {
    position: 'absolute',
    top: 102,
    left: 16,
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 26,
    letterSpacing: -0.7,
  },
  instantRow: {
    position: 'absolute',
    top: 114,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  instantEmoji: { fontSize: 14, marginRight: 1 },
  instantText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12 },
  grossRow: {
    position: 'absolute',
    top: 134,
    left: 16,
    right: 12,
    height: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grossLeft: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  grossText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 12, letterSpacing: -0.1 },
  arrive: {
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(21,19,31,0.62)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  arriveEmoji: { fontSize: 14, marginRight: 3 },
  arriveText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12 },
  arriveTime: { marginLeft: 2, fontFamily: 'Poppins_700Bold', fontSize: 12, color: '#fff' },
  place: {
    position: 'absolute',
    top: 164,
    left: 16,
    height: 26,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 9,
    paddingRight: 12,
    maxWidth: '92%',
  },
  placeWide: { width: 322, paddingRight: 6, letterSpacing: -0.25 },
  placeText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 13, flexShrink: 1 },
  placeTight: { letterSpacing: -0.25, fontSize: 12 },
  travelRow: {
    position: 'absolute',
    left: 16,
    right: 108,
    bottom: 13,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  travelChip: {
    height: 28,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
    paddingRight: 2,
    gap: 1,
  },
  travelEmoji: { fontSize: 14, lineHeight: 16 },
  travelText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12, lineHeight: 14 },
  contract: {
    position: 'absolute',
    right: 12,
    bottom: 13,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    paddingRight: 11,
    gap: 5,
    shadowColor: '#15131F',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  contractText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 },
  dim: { flex: 1, backgroundColor: 'rgba(21,19,31,0.48)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
    shadowColor: '#15131F',
    shadowOpacity: 0.25,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: -10 },
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#E3DEF0', alignSelf: 'center', marginBottom: 12 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sheetLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEBF8',
    overflow: 'hidden',
  },
  sheetLogoImg: { width: 32, height: 32 },
  sheetTitle: { fontFamily: 'Poppins_700Bold', fontSize: 18, letterSpacing: -0.3, color: '#15131F' },
  sheetSub: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799', marginTop: 1 },
  sheetClose: {
    marginLeft: 'auto',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCloseText: { fontFamily: 'Poppins_500Medium', fontSize: 18, color: '#5B21B6' },
  rows: { borderRadius: 18, backgroundColor: '#FAF8FF', borderWidth: 1, borderColor: '#EFEBF8', paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBF8',
  },
  rowLabel: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#3A3748' },
  rowStrong: { fontFamily: 'Poppins_700Bold', color: '#15131F' },
  rowSub: { fontFamily: 'Poppins_400Regular', fontSize: 10.5, color: '#8A8799', marginTop: 1 },
  rowValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#15131F' },
  rowNet: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#7C3AED' },
  rowInstant: { fontFamily: 'Poppins_700Bold', color: '#5B21B6' },
  note: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteIcon: {
    width: 22,
    height: 22,
    borderRadius: 8,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#3A3748' },
  disclaimer: { marginTop: 10, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#9A97A8' },
});
