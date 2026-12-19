import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppBackground, BackButton, BottomSheet } from '../components/home/ScreenChrome';
import { FrostedGlass } from '../components/home/FrostedGlass';
import { getShot, subscribeShot } from '../shot/iosShot';
import { getE2eMode } from '../e2e/launch';
import { iconSlotStyle, poppinsLineHeight, poppinsTextStyle } from '../components/home/poppinsAlign';
import { AmberBolt, BuildingMark } from '../components/home/tabMarks';
import { TravelMark } from '../components/home/ShiftExperience';
import { LanguageButton } from '../components/LanguageButton';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { CheckMarkBox } from '../components/CheckMarkBox';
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { offsetDateISO, toLocalISODate } from '../data/seedShifts';
import { DUTCH_CITIES } from '../data/dutchCities';
import { distanceKmBetween } from '../lib/geo';
import { FilterPanel, LocationFinder, type PlaceHit } from '../components/home/HomeFindSheets';
import { PRESET_CATEGORIES, categoryMatch, inferCategories } from '../components/home/jobCategories';
import { FULL_TIME_JOBS, appleMapsUrl, loadNotices, shiftFromCard } from '../data/homeCatalog';
import { pushNotice } from '../data/homeCatalog';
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
  formatEuroGroup,
  formatHM,
  formatHoursLabel,
  fullShiftMoney,
  parseHM,
  spotsAppearance,
  quoteFor,
  shortRole,
  startsInLabel,
  type LiveCardInput,
} from '../components/home/livePay';
import { BrandLogo, BrandWatermark } from '../components/home/BrandLogo';
import { companyBrand } from '../components/home/companyBrand';
import { translateShiftTitle } from '../i18n/shiftCopy';
import { listingCover } from '../data/listingCover';
import { workerIsVerified } from '../utils/profileReady';

const ES_LOGO = require('../../assets/es-logo.png');
const POSTNL_COVER = require('../../assets/postnl-cover-hd.png');
const MCD_COVER = require('../../assets/shifts/hospitality-kitchen.jpg');
const POSTNL_LOGO = require('../../assets/postnl-logo.png');

const GRADIENT = ['#AB5FFD', '#7A2CF5', '#6221DD', '#3A1699'] as const;
const GRADIENT_LOCATIONS = [0, 0.4, 0.7, 1] as const;
/** CSS linear-gradient(160deg) mapped into the view box. */
const GRADIENT_START = { x: 0.33, y: 0.03 };
const GRADIENT_END = { x: 0.67, y: 0.97 };

type BoardTab = 'live' | 'asap' | 'full';

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} maxFontSizeMultiplier={1} {...props} />;
}

const WORD = {
  fontFamily: 'Poppins_800ExtraBold_Italic',
  fontSize: 25,
  lineHeight: 36,
  letterSpacing: -0.5,
} as const;

function GradientShift() {
  if (Platform.OS === 'web') {
    return (
      <Tx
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
      </Tx>
    );
  }
  return (
    <MaskedView style={styles.shiftMask} maskElement={<Tx style={WORD}>Shift</Tx>}>
      <LinearGradient
        colors={GRADIENT}
        locations={GRADIENT_LOCATIONS}
        start={GRADIENT_START}
        end={GRADIENT_END}
      >
        <Tx style={[WORD, styles.wordHidden]}>Shift</Tx>
      </LinearGradient>
    </MaskedView>
  );
}

function homeTopInset(measured: number): number {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const forced = Number(window.localStorage.getItem('extrashift_safe_top') || '');
    if (forced > 0) return forced;
  }
  return measured;
}

function minutesNow(): number {
  return amsterdamClock().minutes;
}

function secondsNow(): number {
  return amsterdamClock().seconds;
}

function passesHomeCard(
  card: { title: string; company: string; city: string; distanceKm: number; rate: number; requirements?: string[]; walkMin: number; bikeMin: number; carMin: number },
  filters: { origin: PlaceHit; radius: number; minRate: number; categories: string[]; travelMode: 'any' | 'walk' | 'bike' | 'car' | '9292' }
): boolean {
  if (card.rate < filters.minRate) return false;
  const known = DUTCH_CITIES.find((item) => item.name.toLowerCase() === card.city.toLowerCase());
  const km = known ? distanceKmBetween(filters.origin.lat, filters.origin.lng, known.lat, known.lng) : card.distanceKm;
  if (km > filters.radius) return false;
  if (!categoryMatch(inferCategories(card.title, card.requirements, card.company), filters.categories)) return false;
  if (filters.travelMode === 'walk' || filters.travelMode === 'bike' || filters.travelMode === 'car') {
    const best = card.walkMin <= card.bikeMin && card.walkMin <= card.carMin ? 'walk' : card.bikeMin <= card.carMin ? 'bike' : 'car';
    if (best !== filters.travelMode) return false;
  }
  return true;
}

function distanceLabel(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

const PIN_ICON = 14;

/** Cap center vs line-box center. Negative moves the glyphs up. */
function homePhrases(language: string) {
  if (language === 'nl') {
    return {
      live: 'Nu live',
      soon: 'Begint snel',
      full: 'Vast werk',
      contractTitle: 'Elke shift heeft een contract',
      contractSub: 'Veilige betaling, belasting en verzekering inbegrepen.',
      emptyLiveTitle: 'Nu geen live shifts',
      emptyLiveBody: 'Nieuwe shifts verschijnen hier zodra een bedrijf ze plaatst. Zet meldingen aan of verruim je afstand.',
      emptySoonTitle: 'Geen shifts die snel beginnen',
      emptySoonBody: 'ASAP-shifts verschijnen hier zodra een bedrijf vandaag of morgen iemand nodig heeft.',
      emptyFullTitle: 'Nu geen vast werk',
      emptyFullBody: 'Vaste banen verschijnen hier als een bedrijf iemand zoekt.',
      widen: 'Afstand verruimen',
      alerts: 'Meldingen aanzetten',
      arrive: 'Aankomst om',
      jump: 'Doe mee',
      instant: 'direct na de shift',
      spots: 'plekken vrij',
    };
  }
  return {
    live: 'Live now',
    soon: 'Starting soon',
    full: 'Full-time',
    contractTitle: 'Every shift comes with a contract',
    contractSub: 'Safe pay, taxes and insurance included.',
    emptyLiveTitle: 'No live shifts right now',
    emptyLiveBody: 'New shifts appear here the moment a company posts them. Turn on notifications or widen your distance.',
    emptySoonTitle: 'No shifts starting soon',
    emptySoonBody: 'ASAP shifts show up here as soon as a company needs someone today or tomorrow. Widen your distance or turn on alerts.',
    emptyFullTitle: 'No full-time jobs right now',
    emptyFullBody: 'Full-time roles appear here when a company is hiring. Widen your distance or turn on alerts.',
    widen: 'Widen distance',
    alerts: 'Turn on alerts',
    arrive: 'Arrive at',
    jump: 'Jump in',
    instant: 'instant after shift',
    spots: 'spots left',
  };
}

function pinTextShift(fontSize: number, lineHeight: number): number {
  const baselineFromTop = (1050 / 1000) * fontSize;
  const capCenterFromTop = baselineFromTop - (700 / 1000) * fontSize * 0.5;
  return Number((lineHeight / 2 - capCenterFromTop).toFixed(1));
}

function PlaceLine({ company, city, distance }: { company: string; city: string; distance: string }) {
  const nudge = Platform.OS === 'ios' ? { transform: [{ translateY: 2 }] } : null;
  return (
    <View style={styles.placeText}>
      <Tx
        pointerEvents="none"
        style={[styles.placeLine, nudge]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {company} · {city} · {distance}
      </Tx>
    </View>
  );
}

function fromShift(shift: Shift, language: LanguageCode): LiveCardInput {
  const km = Math.max(shift.distanceKm, 0.4);
  const name = shift.companyName;
  const variant = /postnl/i.test(name) ? 'postnl' : /mcdonald/i.test(name) ? 'mcdonalds' : 'plain';
  return {
    id: shift.id,
    shiftId: shift.id,
    title: translateShiftTitle(shift.title[language] || shift.title.en, language),
    company: name,
    city: shift.city,
    address: shift.address,
    requirements: shift.requirements[language],
    distanceKm: km,
    rate: shift.hourlyRate,
    netRatio: 0.85,
    teamStart: shift.startTime,
    end: shift.endTime,
    walkMin: Math.max(1, Math.round(km * 12)),
    bikeMin: Math.max(1, Math.round(km * 3)),
    carMin: Math.max(1, Math.round(km * 0.77)),
    breakMin: shift.breakMinutes || 30,
    eor: name,
    variant,
    spotsLeft: shift.spotsLeft,
  };
}

export const HomeInboxScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <View style={styles.inbox}>
      <View style={styles.inboxBack}>
        <BackButton onPress={() => navigation.goBack()} />
      </View>
      <Tx style={styles.inboxTitle}>No messages yet</Tx>
    </View>
  );
};

export const HomeMockScreen: React.FC<{
  showFind?: boolean;
  showBooked?: boolean;
}> = ({ showFind, showBooked }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const topInset = homeTopInset(insets.top);
  const { state, refreshRemote, updateProfile, setFilters, ensureShift, joinShiftNow, setLanguage } = useApp();
  const phrases = homePhrases(state.language);
  const [tab, setTab] = useState<BoardTab>(getShot()?.tab ?? 'live');
  const [langOpen, setLangOpen] = useState(false);
  const shotDetailOpened = React.useRef(false);
  const listRef = React.useRef<{ scrollTo: (options: { y: number; animated?: boolean }) => void } | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [origin, setOrigin] = useState<PlaceHit>({ name: state.profile.city || 'Tilburg', lat: 51.5606, lng: 5.0919 });
  const [radius, setRadius] = useState(getE2eMode() === 'worker' ? 25 : 5);
  const [toast, setToast] = useState('');
  const [locOpen, setLocOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [contractCard, setContractCard] = useState<LiveCardInput | null>(null);
  const [contractAgreed, setContractAgreed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(false);
  const [minRate, setMinRate] = useState(14.99);
  const [travelMode, setTravelMode] = useState<'any' | 'walk' | 'bike' | 'car' | '9292'>('any');
  const [categories, setCategories] = useState<string[]>(PRESET_CATEGORIES);
  const [sort, setSort] = useState<'recommended' | 'pay' | 'distance' | 'start'>('recommended');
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

  const halfHour = Math.floor(amsterdamClock().minutes / 30);
  const liveCards = useMemo(() => {
    const today = toLocalISODate(new Date());
    const nowHM = formatHM(amsterdamClock().minutes);
    const real = shiftsForWorkerBrowse(state.shifts, isDemoMode).filter((shift) => {
      if (shift.dateISO !== today || shift.spotsLeft <= 0 || shift.id.startsWith('demo-')) return false;
      if (shift.endTime <= shift.startTime) return true;
      return shift.endTime > nowHM;
    });
    if (real.length === 0) {
      if (state.sessionEmail && !isDemoMode) return [];
      return demoLiveCards(amsterdamClock().minutes, state.language);
    }
    return real.map((shift) => fromShift(shift, state.language));
  }, [state.shifts, state.language, halfHour]);

  useEffect(() => {
    if (!liveCards.some((card) => card.id.startsWith('demo-'))) return;
    for (const card of liveCards) ensureShift(shiftFromCard(card));
  }, [liveCards, ensureShift]);

  const refreshUnread = React.useCallback(() => {
    loadNotices()
      .then((items) => setUnread(items.some((item) => !item.read)))
      .catch(() => {});
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      refreshUnread();
    }, [refreshUnread])
  );

  const nowMin = minutesNow();
  const nowSec = secondsNow();
  const today = toLocalISODate(new Date());
  const tomorrow = offsetDateISO(1);

  const asapCards = useMemo(() => {
    const owned = shiftsForWorkerBrowse(state.shifts, isDemoMode).filter((shift) => !shift.id.startsWith('demo-'));
    const liveSession = Boolean(state.sessionEmail) && !isDemoMode;
    const pool = liveSession ? owned : owned.length > 0 ? owned : state.shifts.filter((shift) => !shift.id.startsWith('demo-'));
    const cards = pool
      .filter((shift) => shift.spotsLeft > 0 && (shift.dateISO === today || shift.dateISO === tomorrow))
      .map((shift) => ({
        ...fromShift(shift, state.language),
        dateLabel: shift.dateISO === today ? (state.language === 'nl' ? 'Vandaag' : 'Today') : (state.language === 'nl' ? 'Morgen' : 'Tomorrow'),
      }))
      .filter((card) => {
        if (!passesHomeCard(card, { origin, radius, minRate, categories, travelMode })) return false;
        return true;
      });
    const rank = (card: LiveCardInput) => {
      const hit = (card.requirements ?? []).some((req) =>
        state.profile.certificates.some((item) => req.toLowerCase().includes(item.toLowerCase().slice(0, 4)))
      );
      return hit ? 0 : 1;
    };
    return cards.sort((a, b) => {
      if (sort === 'pay') return b.rate - a.rate;
      if (sort === 'distance') return a.distanceKm - b.distanceKm;
      if (sort === 'start') return a.teamStart.localeCompare(b.teamStart);
      return rank(a) - rank(b) || b.rate - a.rate;
    });
  }, [state.shifts, state.language, state.profile.certificates, state.sessionEmail, today, tomorrow, origin, radius, minRate, categories, travelMode, sort]);

  const fullJobs = useMemo(
    () => (isDemoMode ? FULL_TIME_JOBS : []).filter((job) => {
      const hourly = job.salaryMonth / Math.max(1, job.hoursWeek * 4.3);
      if (hourly < minRate) return false;
      if (!passesHomeCard(
        { title: job.title, company: job.company, city: job.city, distanceKm: job.distanceKm, rate: hourly, requirements: [], walkMin: 1, bikeMin: 1, carMin: 1 },
        { origin, radius, minRate: 0, categories, travelMode: 'any' }
      )) return false;
      return true;
    }),
    [origin, radius, minRate, categories]
  );

  const heading = tab === 'asap' ? phrases.soon : tab === 'full' ? phrases.full : phrases.live;
  const headingCount = tab === 'asap' ? asapCards.length : tab === 'full' ? fullJobs.length : liveCards.filter((card) => passesHomeCard(card, { origin, radius, minRate, categories, travelMode })).length;

  const widenDistance = () => {
    const next = radius < 25 ? 25 : radius < 50 ? 50 : Math.min(350, radius + 25);
    setRadius(next);
    setFilters({ maxDistanceKm: next });
    const label = next.toFixed(next % 1 === 0 ? 0 : 1).replace('.', ',');
    setToast(state.language === 'nl' ? `Afstand is nu ${label} km` : `Distance is now ${label} km`);
  };

  const turnOnAlerts = () => {
    void (async () => {
      let granted = false;
      try {
        const Notifications = await import('expo-notifications');
        const current = await Notifications.getPermissionsAsync();
        granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
      } catch {
        granted = false;
      }
      updateProfile({ notifyShifts: true });
      setUnread(true);
      setToast(
        granted
          ? state.language === 'nl'
            ? 'Meldingen staan aan'
            : 'Alerts are on'
          : state.language === 'nl'
            ? 'Meldingen staan aan in de app. Zet ze ook aan bij iPhone-instellingen.'
            : 'Alerts are on in the app. Allow notifications in iPhone Settings to get them on this phone.'
      );
    })();
  };

  const openShift = (card: LiveCardInput) => {
    ensureShift(shiftFromCard(card));
    navigation.navigate('HomeShift', { shiftId: card.shiftId || card.id });
  };

  useEffect(() => {
    const apply = () => {
      const shot = getShot();
      if (!shot) return;
      setTab(shot.tab);
      if (shot.screen === 'scrolled' || shot.screen === 'mcd' || shot.screen === 'home-bottom') {
        setTimeout(() => listRef.current?.scrollTo({ y: shot.screen === 'home-bottom' ? 980 : shot.screen === 'mcd' ? 340 : 520, animated: false }), 200);
        setTimeout(() => listRef.current?.scrollTo({ y: shot.screen === 'home-bottom' ? 980 : shot.screen === 'mcd' ? 340 : 520, animated: false }), 900);
      }
      if (shot.screen === 'contract') {
        const card = demoLiveCards(amsterdamClock().minutes, state.language).find((item) => item.id === 'demo-postnl')
          || demoLiveCards(amsterdamClock().minutes, state.language)[0];
        if (card) {
          ensureShift(shiftFromCard(card));
          navigation.navigate('ContractPreview', { shiftId: card.shiftId || card.id });
        }
      }
      if (shot.screen === 'empty') setMinRate(999);
      if (shot.screen === 'filters') setFilterOpen(true);
      if (shot.screen === 'messages') navigation.navigate('Messages');
      if (shot.screen === 'money' || shot.screen === 'money-sheet' || shot.screen === 'payouts') navigation.navigate('MainTabs', { screen: 'Money' });
      if (shot.screen === 'chat') navigation.navigate('SupportChat', { conversationId: 'shot', language: 'en' });
      if (shot.screen === 'company') navigation.navigate('CompanyPublic', { companyName: 'PostNL' });
      if (shot.screen === 'location') setLocOpen(true);
      if (shot.screen === 'notes') navigation.navigate('Notifications');
      if (shot.screen === 'note') navigation.navigate('NotificationDetail', { noticeId: 'n-live' });
      if (shot.screen === 'profile') navigation.navigate('MainTabs', { screen: 'Profile' });
      if (shot.screen === 'identity') navigation.navigate('ProfilePage', { page: 'identity' });
      if (shot.screen === 'pay' || shot.screen === 'drag') {
        const card = demoLiveCards(amsterdamClock().minutes, state.language)[0];
        if (card) navigation.navigate('PaySheet', { card });
      }
      if (shot.screen === 'home' || shot.screen === 'home-bottom') {
        setTimeout(() => listRef.current?.scrollTo({ y: shot.screen === 'home-bottom' ? 980 : 280, animated: false }), 400);
      }
      if (shot.screen === 'verify-progress') navigation.navigate('ProfilePage', { page: 'identity' });
      if ((shot.screen !== 'detail' && shot.screen !== 'travel' && shot.screen !== 'mcd-detail' && shot.screen !== 'id-detail') || shotDetailOpened.current) return;
      const wanted = shot.screen === 'mcd-detail' ? 'demo-mcdonalds' : shot.screen === 'id-detail' ? 'demo-idlogistics' : 'demo-postnl';
      const card = demoLiveCards(amsterdamClock().minutes, state.language).find((item) => item.id === wanted);
      if (!card) return;
      shotDetailOpened.current = true;
      ensureShift(shiftFromCard(card));
      navigation.navigate('HomeShift', { shiftId: card.shiftId || card.id });
    };
    apply();
    return subscribeShot(apply);
  }, [ensureShift, navigation]);

  const startJoin = (card: LiveCardInput) => {
    if (!workerIsVerified(state.profile)) {
      navigation.navigate('ProfilePage', { page: 'identity' });
      return;
    }
    if (state.sessionEmail && !isDemoMode && String(card.shiftId || card.id).startsWith('demo-')) {
      return;
    }
    ensureShift(shiftFromCard(card));
    navigation.navigate('JumpIn', { card });
  };

  const onRefresh = () => {
    setRefreshing(true);
    const started = Date.now();
    refreshRemote()
      .catch(() => {})
      .finally(() => {
        const wait = Math.max(0, 650 - (Date.now() - started));
        setTimeout(() => {
          setClock(Date.now());
          refreshUnread();
          setRefreshing(false);
        }, wait);
      });
  };

  if (showFind) return <ShiftsScreen />;
  if (showBooked) return <ScheduleScreen />;

  return (
    <View style={styles.root}>
      <AppBackground />

      <View
        onLayout={(event) => {
          const next = Math.round(event.nativeEvent.layout.height);
          if (next > 0 && next !== headerHeight) setHeaderHeight(next);
        }}
        style={[styles.header, { paddingTop: topInset }]}
      >
        <FrostedGlass style={StyleSheet.absoluteFill} />
        <View style={styles.logoLine}>
          <View style={styles.logoRow}>
            <Image source={ES_LOGO} style={styles.logoImg} resizeMode="contain" />
            <Tx style={styles.extraWord}>Extra</Tx>
            <GradientShift />
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => navigation.navigate('Messages')}
              style={styles.bell}
              accessibilityRole="button"
              accessibilityLabel="Chat"
              testID="home-chat"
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
            <Pressable
              onPress={() => navigation.navigate('Notifications')}
              style={styles.bell}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              testID="home-notifications"
            >
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"
                  fill={unread ? '#7C3AED' : 'none'}
                  stroke={unread ? '#7C3AED' : '#15131F'}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path d="M10 21h4" stroke={unread ? '#7C3AED' : '#15131F'} strokeWidth={1.8} strokeLinecap="round" />
              </Svg>
            </Pressable>
            <Pressable onPress={() => setFilterOpen(true)} style={styles.bell} accessibilityRole="button" accessibilityLabel="Filter" testID="home-filter">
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
            </Pressable>
          </View>
        </View>
        <View style={styles.toggle}>
          <Pressable style={[styles.seg, tab === 'live' && styles.segOn]} onPress={() => setTab('live')} testID="tab-live" accessibilityRole="button" accessibilityLabel="LIVE">
            <View style={styles.segLabel}>
              <View style={iconSlotStyle(14)}><View style={styles.segDot} /></View>
              <Tx style={[tab === 'live' ? styles.segOnText : styles.segText, poppinsTextStyle(14)]}>LIVE</Tx>
            </View>
          </Pressable>
          <Pressable style={[styles.seg, tab === 'asap' && styles.segOn]} onPress={() => setTab('asap')} testID="tab-asap" accessibilityRole="button" accessibilityLabel="ASAP">
            <View style={styles.segLabel}>
              <View style={iconSlotStyle(14)}><AmberBolt fontSize={14} /></View>
              <Tx style={[tab === 'asap' ? styles.segOnText : styles.segText, poppinsTextStyle(14)]}>ASAP</Tx>
            </View>
          </Pressable>
          <Pressable style={[styles.seg, tab === 'full' && styles.segOn]} onPress={() => setTab('full')} testID="tab-full" accessibilityRole="button" accessibilityLabel="Full-Time">
            <View style={styles.segLabel}>
              <View style={iconSlotStyle(14)}><BuildingMark fontSize={14} /></View>
              <Tx style={[tab === 'full' ? styles.segOnText : styles.segText, poppinsTextStyle(14)]}>Full-Time</Tx>
            </View>
          </Pressable>
        </View>
        <View style={styles.liveRow}>
          <View style={styles.liveTitleRow}>
            <Tx style={styles.liveTitle}>{heading}</Tx>
            <Tx style={styles.liveCount}>{headingCount}</Tx>
          </View>
          <LanguageButton language={state.language === 'nl' ? 'nl' : 'en'} onPress={() => setLangOpen(true)} />
          <Pressable onPress={() => setLocOpen(true)} style={styles.locPill} accessibilityRole="button" accessibilityLabel="Location" testID="home-location">
            <View style={styles.inlineIcon}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"
                  stroke="#7C3AED"
                  strokeWidth={2}
                />
                <Circle cx={12} cy={9.5} r={2.4} stroke="#7C3AED" strokeWidth={2} />
              </Svg>
            </View>
            <Tx style={styles.locPillText}>{origin.name.split(',')[0]} · {radius.toFixed(1).replace('.', ',')} km</Tx>
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={(node) => {
          listRef.current = node as { scrollTo: (options: { y: number; animated?: boolean }) => void } | null;
        }}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        bounces
        alwaysBounceVertical
        overScrollMode="always"
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustsScrollIndicatorInsets={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7A2CF5" />}
        contentContainerStyle={{
          paddingTop: (headerHeight || topInset + 180) + 8,
          paddingBottom: 140,
        }}
      >
      <Pressable
        onPress={() => navigation.navigate('ContractExplainer')}
        style={({ pressed }) => [styles.promise, pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] }]}
        accessibilityRole="button"
        accessibilityLabel="The Promise"
        testID="home-promise"
      >
        <LinearGradient colors={['#3B0764', '#6D28D9', '#8B5CF6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.promiseFill}>
          <View style={styles.promiseMark}>
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
              <Path d="M12 2.5l7.2 2.9v5.6c0 4.8-3.1 8.4-7.2 10.2C8 19.4 4.8 15.8 4.8 11V5.4z" fill="#fff" />
              <Path d="M8.6 12.1l2.2 2.2 4.6-4.8" stroke="#5B21B6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
          <View style={styles.promiseText}>
            <Tx style={styles.promiseKicker}>{state.language === 'nl' ? 'DE BELOFTE' : 'THE PROMISE'}</Tx>
            <Tx style={styles.promiseTitle}>{phrases.contractTitle}</Tx>
            <Tx style={styles.promiseSub}>{phrases.contractSub}</Tx>
          </View>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path d="M9 5l7 7-7 7" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </LinearGradient>
      </Pressable>

      {toast ? <Tx style={styles.toast}>{toast}</Tx> : null}
      {tab === 'live' && liveCards.filter((card) => passesHomeCard(card, { origin, radius, minRate, categories, travelMode })).length === 0 ? (
        <EmptyBoard
          title={phrases.emptyLiveTitle}
          body={phrases.emptyLiveBody}
          widen={phrases.widen}
          alerts={phrases.alerts}
          onWiden={widenDistance}
          onAlerts={turnOnAlerts}
        />
      ) : null}
      {tab === 'live' && liveCards.filter((card) => passesHomeCard(card, { origin, radius, minRate, categories, travelMode })).map((card) => (
        <LiveCardView
          key={card.id}
          card={card}
          nowMin={nowMin}
          nowSec={nowSec}
          pulse={pulse}
          onOpen={() => openShift(card)}
          onInfo={() => navigation.navigate('PaySheet', { card })}
          onJump={() => startJoin(card)}
        />
      ))}
      {tab === 'asap' && asapCards.length === 0 ? (
        <EmptyBoard
          title={phrases.emptySoonTitle}
          body={phrases.emptySoonBody}
          widen={phrases.widen}
          alerts={phrases.alerts}
          onWiden={widenDistance}
          onAlerts={turnOnAlerts}
        />
      ) : null}
      {tab === 'asap' && asapCards.map((card) => (
        <LiveCardView
          key={card.id}
          card={card}
          nowMin={nowMin}
          nowSec={nowSec}
          pulse={pulse}
          tone="asap"
          onOpen={() => openShift(card)}
          onInfo={() => navigation.navigate('PaySheet', { card })}
          onJump={() => startJoin(card)}
        />
      ))}
      {tab === 'full' && fullJobs.length === 0 ? (
        <EmptyBoard
          title={phrases.emptyFullTitle}
          body={phrases.emptyFullBody}
          widen={phrases.widen}
          alerts={phrases.alerts}
          onWiden={widenDistance}
          onAlerts={turnOnAlerts}
        />
      ) : null}
      {tab === 'full' && fullJobs.map((job) => (
        <FullTimeCard
          key={job.id}
          job={job}
          onOpen={() => navigation.navigate('FullTimeDetail', { jobId: job.id })}
        />
      ))}

      </ScrollView>

      <ChoiceSheet
        visible={locOpen}
        title="Place and distance"
        onClose={() => setLocOpen(false)}
      >
        <LocationFinder
          place={origin}
          radius={radius}
          onPlace={setOrigin}
          onRadius={setRadius}
          onApply={() => {
            updateProfile({ city: origin.name.split(',')[0] });
            setFilters({ maxDistanceKm: radius });
            setLocOpen(false);
          }}
        />
      </ChoiceSheet>
      <ChoiceSheet
        visible={filterOpen}
        title="Filters"
        onClose={() => setFilterOpen(false)}
        onReset={() => {
          setMinRate(14.99);
          setTravelMode('any');
          setCategories(PRESET_CATEGORIES);
          setSort('recommended');
        }}
        footer={
          <Pressable onPress={() => setFilterOpen(false)} testID="show-shifts" accessibilityRole="button" accessibilityLabel="Show shifts">
            <LinearGradient colors={['#7C3AED', '#A78BFA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheetSave}>
              <Tx style={styles.sheetSaveText}>Show shifts ({headingCount})</Tx>
            </LinearGradient>
          </Pressable>
        }
      >
        <FilterPanel
          minRate={minRate}
          maxRate={Math.max(14.99, ...state.shifts.map((shift) => shift.hourlyRate), 21)}
          onMinRate={setMinRate}
          travel={travelMode}
          onTravel={setTravelMode}
          address={`${origin.name}, Netherlands`}
          categories={categories}
          onToggle={(id) => setCategories((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))}
          sort={sort}
          onSort={setSort}
        />
      </ChoiceSheet>
      <LanguagePickerModal
        visible={langOpen}
        activeLanguage={state.language === 'nl' ? 'nl' : 'en'}
        title={state.language === 'nl' ? 'Taal' : 'Language'}
        onSelect={(code) => setLanguage(code, true)}
        onClose={() => setLangOpen(false)}
      />
      <BottomSheet
        visible={contractCard != null}
        onClose={() => setContractCard(null)}
      >
        <View style={styles.grab} />
        <Tx style={styles.sheetTitle}>Shift contract</Tx>
        <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
          <Tx style={styles.contractBody}>
            {contractCard
              ? `${contractCard.title} at ${contractCard.company}, ${contractCard.address || contractCard.city}. The employer is ${contractCard.eor}, not Extra Shift. Pay is at least €14,99/h, pre-funded into escrow. You receive 90% after the shift as a wage advance. Breaks are set by the company. The shift cannot exceed 12 hours.`
              : ''}
          </Tx>
        </ScrollView>
        <Pressable onPress={() => setContractAgreed((value) => !value)} style={styles.checkRow}>
          <CheckMarkBox checked={contractAgreed} />
          <Tx style={styles.contractBody}>I have read this contract and I sign it.</Tx>
        </Pressable>
        <Pressable
          onPress={() => {
            if (!contractCard || !contractAgreed) return;
            if (!workerIsVerified(state.profile)) {
              setContractCard(null);
              navigation.navigate('ProfilePage', { page: 'identity' });
              return;
            }
            const shift = shiftFromCard(contractCard);
            ensureShift(shift);
            const applicationId = joinShiftNow(shift);
            if (!applicationId) return;
            pushNotice({
              id: `n-${applicationId}`,
              kind: 'contract',
              title: 'Contract signed',
              body: `${shift.title.en} at ${shift.companyName}.`,
              at: new Date().toISOString(),
              read: false,
            }).catch(() => {});
            setContractCard(null);
            navigation.navigate('YoureIn', { shiftId: shift.id, applicationId });
          }}
          style={[styles.sheetSave, !contractAgreed && { opacity: 0.45 }]}
        >
          <Tx style={styles.sheetSaveText}>Sign and continue</Tx>
        </Pressable>
      </BottomSheet>
    </View>
  );
};

const LiveCardView: React.FC<{
  card: LiveCardInput;
  nowMin: number;
  nowSec: number;
  pulse: Animated.Value;
  onOpen: () => void;
  onInfo: () => void;
  onJump: () => void;
  netText?: string;
  instantText?: string;
  tone?: 'live' | 'asap';
}> = ({ card, nowMin, nowSec, pulse, onOpen, onInfo, onJump, netText, instantText, tone = 'live' }) => {
  const { state } = useApp();
  const pay = tone === 'asap' ? quoteFor(card, nowMin, nowSec) : computeLivePay(card, nowMin, nowSec);
  const money = fullShiftMoney(card);
  const words = homePhrases(state.language);
  const spots = card.spotsLeft ?? 2;
  const spotTone = spotsAppearance(spots);
  const ring = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const travelMins = pay.mode === 'walk' ? card.walkMin : pay.mode === 'bike' ? card.bikeMin : card.carMin;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onOpen}
        style={styles.cardHit}
        accessibilityRole="button"
        accessibilityLabel={card.title}
        testID={`live-card-${card.id}`}
      />
      <View
        style={[
          styles.cardFill,
          card.variant === 'mcdonalds' && styles.cardMc,
          card.variant === 'plain' && { backgroundColor: companyBrand(card.company).color },
        ]}
        pointerEvents="none"
      >
      <Image source={listingCover(card.company, card.variant)} style={styles.cover} resizeMode="cover" />
      <View style={[styles.cover, { backgroundColor: 'rgba(12,10,18,0.46)' }]} />

      {tone === 'asap' ? (
        <View style={[styles.liveBadge, styles.asapBadge]}>
          <View style={iconSlotStyle(12)}><AmberBolt fontSize={12} /></View>
          <Tx style={[styles.asapBadgeText, poppinsTextStyle(12)]} numberOfLines={1}>{startsInLabel(card, nowMin)}</Tx>
        </View>
      ) : (
      <View style={styles.liveBadge}>
        <View style={[styles.liveDotWrap, iconSlotStyle(12.5)]}>
          <Animated.View style={[styles.liveHalo, { opacity: ringOpacity, transform: [{ scale: ring }] }]} />
          <View style={styles.liveDot} />
        </View>
        <Tx style={[styles.liveBadgeText, poppinsTextStyle(12.5)]} numberOfLines={1}>
          {netText ? 'JOB' : 'LIVE'} · {netText ? card.city : endsInLabel(pay.remainSec, state.language)} 🤑
        </Tx>
      </View>
      )}

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(pay.progress * 1000) / 10}%` }]} />
      </View>

      </View>
      <View pointerEvents="none" style={[styles.badge, card.variant === 'mcdonalds' && styles.badgeMc, card.variant === 'plain' && styles.badgePlain]}>
        {card.variant === 'postnl' ? (
          <Image source={POSTNL_LOGO} style={styles.badgeImg} resizeMode="contain" />
        ) : card.variant === 'mcdonalds' ? (
          <Svg width={42} height={42} viewBox="0 0 42 42">
            <Path
              d="M6 36C6 18 9 7 15 7c3 0 4.5 6 6 13 1.5-7 3-13 6-13 6 0 9 11 9 29h-5c0-13-1.5-20-3.2-20-1.2 0-2.3 6-2.8 20h-6c-.5-14-1.6-20-2.8-20C11.5 16 10 23 10 36z"
              fill="#FFC72C"
            />
          </Svg>
        ) : (
          <BrandLogo name={card.company} size={36} />
        )}
      </View>

      <View style={styles.cardCopy} pointerEvents="box-none">
      <Tx
        pointerEvents="none"
        style={styles.role}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.68}
      >
        {tone === 'asap' ? shortRole(card.title, card.company, state.language) : card.title}
      </Tx>
      <View style={styles.netRow} pointerEvents="box-none">
        <View style={styles.netLeft} pointerEvents="box-none">
          <Tx pointerEvents="none" style={styles.net} numberOfLines={1}>{netText ?? `€${money.net} net`}</Tx>
          <Pressable
            onPress={onInfo}
            hitSlop={8}
            style={styles.infoHit}
            accessibilityRole="button"
            accessibilityLabel="Pay details"
          >
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Circle cx={8} cy={8} r={6.6} stroke="#fff" strokeWidth={1.4} fill="none" />
              <Path d="M8 7.2v4" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
              <Circle cx={8} cy={4.8} r={0.9} fill="#fff" />
            </Svg>
          </Pressable>
        </View>
        <View style={styles.instantInline} pointerEvents="none">
          <View style={iconSlotStyle(12)}><AmberBolt fontSize={12} /></View>
          <Tx style={[styles.instantText, poppinsTextStyle(12)]} numberOfLines={1}>
            {instantText ?? `€${money.instant} ${words.instant}`}
          </Tx>
        </View>
      </View>
      <View style={styles.spotsRow} pointerEvents="none">
        <Tx style={[styles.spotsPill, { backgroundColor: spotTone.background, color: spotTone.color }]}>
          {spots} {words.spots}
        </Tx>
      </View>
      <View style={styles.cardFoot}>
      <View style={styles.arriveWrap} pointerEvents="none">
        <View style={styles.arrive}>
          {tone === 'asap' ? null : (
            <View style={styles.travelSlot}>
              <TravelMark mode={pay.mode} />
            </View>
          )}
          <Tx pointerEvents="none" style={[styles.arriveText, poppinsTextStyle(12)]}>
            {tone === 'asap' ? (
              <>{state.language === 'nl' ? 'Start om' : 'Starts at'} <Tx style={styles.arriveTime}>{formatHM(parseHM(card.teamStart))}</Tx></>
            ) : (
              <>
                {words.arrive} <Tx style={styles.arriveTime}>{formatHM(pay.arriveMin)}</Tx>
                {` · ${formatDuration(travelMins)}`}
              </>
            )}
          </Tx>
        </View>
      </View>
      <View style={styles.bottomRow} pointerEvents="box-none">
        <View style={styles.place} pointerEvents="none">
          <View style={iconSlotStyle(12.5)}>
            <Svg width={14} height={14} viewBox="0 0 24 24">
              <Path d="M12 2.2C8.3 2.2 5.4 5.1 5.4 8.8c0 4.8 6.6 12.6 6.6 12.6s6.6-7.8 6.6-12.6c0-3.7-2.9-6.6-6.6-6.6z" fill="#fff" />
              <Circle cx="12" cy="8.8" r="2.3" fill="#7C3AED" />
            </Svg>
          </View>
          <PlaceLine company={card.company} city={card.city} distance={distanceLabel(card.distanceKm)} />
        </View>
        <Pressable onPress={onJump} hitSlop={8} style={styles.jump} accessibilityRole="button" accessibilityLabel="Jump in" testID={`jump-${card.id}`}>
          <Tx style={[styles.jumpText, poppinsTextStyle(13)]}>{words.jump}</Tx>
          <View style={iconSlotStyle(13)}><AmberBolt fontSize={13} /></View>
        </Pressable>
      </View>
      </View>
      </View>
    </View>
  );
}

function FullTimeCard({
  job,
  onOpen,
}: {
  job: (typeof FULL_TIME_JOBS)[number];
  onOpen: () => void;
}) {
  const brand = companyBrand(job.company);
  const { state } = useApp();
  return (
    <View style={styles.ftCard}>
      <View style={[styles.ftFill, { backgroundColor: brand.color }]} pointerEvents="none">
        <BrandWatermark name={job.company} />
      </View>
      <Pressable onPress={onOpen} style={styles.cardHit} accessibilityRole="button" accessibilityLabel={job.title} />
      <View style={styles.ftBadge} pointerEvents="none">
        <View style={iconSlotStyle(12)}><BuildingMark fontSize={12} /></View>
        <Tx style={[styles.ftBadgeText, poppinsTextStyle(12)]} numberOfLines={1}>{state.language === 'nl' ? 'Vast' : 'Full-time'} · {job.city}</Tx>
      </View>
      <View pointerEvents="none" style={[styles.badge, /mcdonald/i.test(job.company) && styles.badgeMc]}>
        <BrandLogo name={job.company} size={36} />
      </View>
      <View style={styles.ftCopy} pointerEvents="box-none">
        <Tx pointerEvents="none" style={styles.ftTitle} numberOfLines={2}>{translateShiftTitle(job.title, state.language)}</Tx>
        <Tx pointerEvents="none" style={styles.ftSalary}>{formatEuroGroup(job.salaryMonth)} / month</Tx>
        <Tx pointerEvents="none" style={styles.ftMeta}>{job.hoursWeek} h/week</Tx>
        <Tx pointerEvents="none" style={styles.ftMeta} numberOfLines={2}>{job.contractType}</Tx>
        <View style={styles.bottomRowFlush} pointerEvents="box-none">
          <View style={styles.place} pointerEvents="none">
            <View style={iconSlotStyle(12.5)}>
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path d="M12 2.2C8.3 2.2 5.4 5.1 5.4 8.8c0 4.8 6.6 12.6 6.6 12.6s6.6-7.8 6.6-12.6c0-3.7-2.9-6.6-6.6-6.6z" fill="#fff" />
                <Circle cx="12" cy="8.8" r="2.3" fill="#7C3AED" />
              </Svg>
            </View>
            <PlaceLine company={job.company} city={job.city} distance={distanceLabel(job.distanceKm)} />
          </View>
          <Pressable onPress={onOpen} hitSlop={8} style={styles.jump} accessibilityRole="button">
            <Tx style={[styles.jumpText, poppinsTextStyle(13)]}>{state.language === 'nl' ? 'Solliciteer' : 'Apply'}</Tx>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ChoiceSheet({
  visible,
  title,
  onClose,
  onReset,
  footer,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onReset?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.grab} />
      <View style={styles.sheetHead}>
        <Tx style={styles.sheetTitle}>{title}</Tx>
        {onReset ? (
          <Pressable onPress={onReset} hitSlop={8}>
            <Tx style={styles.resetText}>Reset</Tx>
          </Pressable>
        ) : null}
        <Pressable onPress={onClose} style={styles.sheetClose}>
          <Tx style={styles.sheetCloseText}>×</Tx>
        </Pressable>
      </View>
      {footer ? (
        <View style={{ height: Math.round(Dimensions.get('window').height * 0.72) }}>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
            {children}
          </ScrollView>
          <View style={{ paddingTop: 12 }}>{footer}</View>
        </View>
      ) : (
        <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
          {children}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

function EmptyBoard({
  title,
  body,
  widen,
  alerts,
  onWiden,
  onAlerts,
}: {
  title: string;
  body: string;
  widen: string;
  alerts: string;
  onWiden: () => void;
  onAlerts: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="calendar-outline" size={28} color="#7C3AED" />
      </View>
      <Tx style={styles.emptyTitle}>{title}</Tx>
      <Tx style={styles.emptyBody}>{body}</Tx>
      <Pressable onPress={onWiden} style={styles.emptyBtn} testID="widen-distance" accessibilityRole="button" accessibilityLabel={widen}>
        <Tx style={styles.emptyBtnText}>{widen}</Tx>
      </Pressable>
      <Pressable onPress={onAlerts} style={styles.emptyBtnGhost} testID="turn-on-alerts" accessibilityRole="button" accessibilityLabel={alerts}>
        <Tx style={styles.emptyBtnGhostText}>{alerts}</Tx>
      </Pressable>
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
  const held = React.useRef(card);
  if (card) held.current = card;
  const data = held.current;
  if (!data) return null;
  const live = computeLivePay(data, nowMin);
  const money = fullShiftMoney(data);
  const pay = { ...live, ...money, arriveMin: live.arriveMin, progress: live.progress, remainSec: live.remainSec, mode: live.mode };
  const rows: Array<{ label: string; sub?: string; value: string; kind?: 'net' | 'instant' }> = [
    { label: 'Hourly rate', sub: `Gross, set by ${data.company}`, value: `${formatEuro(pay.rate)} / h` },
    {
      label: 'Hours',
      sub: `${formatHM(pay.paidStartMin)} – ${formatHM(pay.endMin)}`,
      value: formatHoursLabel(pay.hours),
    },
    { label: `Break · ${data.breakMin} min`, sub: `set by ${data.company}`, value: 'Unpaid' },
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
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.grab} />
        <View style={styles.sheetHead}>
          <View style={styles.sheetLogo}>
            {data.variant === 'postnl' ? (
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
            <Tx style={styles.sheetTitle}>Pay details</Tx>
            <Tx style={styles.sheetSub}>
              {data.title} · {data.company} · {data.city}
            </Tx>
          </View>
          <Pressable onPress={onClose} style={styles.sheetClose}>
            <Tx style={styles.sheetCloseText}>×</Tx>
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
          <View style={styles.rows}>
            {rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowLabelLine}>
                    {row.kind === 'instant' ? <AmberBolt fontSize={13} /> : null}
                    <Tx style={[styles.rowLabel, row.kind === 'net' && styles.rowStrong, { flex: 1 }]}>
                      {row.label}
                    </Tx>
                  </View>
                  {row.sub ? <Tx style={styles.rowSub}>{row.sub}</Tx> : null}
                </View>
                <Tx
                  style={[
                    styles.rowValue,
                    row.kind === 'net' && styles.rowNet,
                    row.kind === 'instant' && styles.rowInstant,
                  ]}
                >
                  {row.value}
                </Tx>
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
            <Tx style={styles.noteText}>
              Employer pre-funded this shift in escrow (held by our payment provider)
            </Tx>
          </View>
          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M7 3h7l4 4v14H7z" stroke="#7C3AED" strokeWidth={2} />
                <Path d="M14 3v4h4M10 12h5M10 16h5" stroke="#7C3AED" strokeWidth={2} />
              </Svg>
            </View>
            <Tx style={styles.noteText}>Employer of record: {data.eor}</Tx>
          </View>
          <Tx style={styles.disclaimer}>Estimate. Final amounts on your payslip.</Tx>
        </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  inbox: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  inboxBack: { position: 'absolute', top: 56, left: 22 },
  inboxBackText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#15131F' },
  inboxTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, color: '#15131F' },
  root: { flex: 1, backgroundColor: '#fff' },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(231,217,255,0.7)',
    shadowColor: '#15131F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  list: { flex: 1 },
  logoLine: {
    marginTop: 4,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', flexShrink: 0, gap: 10 },
  logoRow: {
    flex: 1,
    minWidth: 0,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImg: { width: 28.4, height: 18, marginRight: 8 },
  extraWord: { ...WORD, color: '#15131F' },
  shiftMask: { marginLeft: 6 },
  wordHidden: { opacity: 0 },
  bell: {
    width: 44,
    height: 44,
    flexShrink: 0,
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
    marginTop: 12,
    height: 46,
    borderRadius: 23,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 4,
    shadowColor: '#15131F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  seg: { flex: 1, borderRadius: 19, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  segLabel: { height: poppinsLineHeight(14), flexDirection: 'row', alignItems: 'center' },
  segOn: { backgroundColor: '#15131F' },
  segDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  segText: { fontFamily: 'Poppins_700Bold', fontSize: 14, lineHeight: 18, color: '#15131F' },
  segOnText: { fontFamily: 'Poppins_700Bold', fontSize: 14, lineHeight: 18, color: '#fff' },
  liveRow: {
    marginTop: 12,
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  liveTitleRow: { flexDirection: 'row', alignItems: 'center' },
  liveTitle: { fontFamily: 'Poppins_700Bold', fontSize: 17, lineHeight: 21, letterSpacing: -0.2, color: '#15131F' },
  liveCount: {
    color: '#7C3AED',
    fontFamily: 'Poppins_700Bold',
    fontSize: 17,
    lineHeight: 21,
    marginLeft: 6,
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F4F0FE',
  },
  locPillText: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
    color: '#5B21B6',
  },
  inlineIcon: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  toast: {
    marginTop: 8,
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 13,
    color: '#5B21B6',
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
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
  promise: {
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 22,
    shadowColor: '#4C1D95',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  promiseFill: {
    borderRadius: 22,
    minHeight: 92,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promiseMark: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseText: { flex: 1, gap: 2 },
  promiseKicker: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 1.2, color: 'rgba(255,255,255,0.72)' },
  promiseTitle: { fontFamily: 'Poppins_700Bold', fontSize: 15, lineHeight: 20, color: '#fff' },
  promiseSub: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 17, color: 'rgba(255,255,255,0.88)' },
  spotsRow: { marginTop: 8, marginHorizontal: 16, flexDirection: 'row' },
  spotsPill: {
    overflow: 'hidden',
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12,
  },
  info: {
    marginHorizontal: 20,
    marginTop: 14,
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
    marginHorizontal: 20,
    marginTop: 11,
    borderRadius: 24,
    backgroundColor: 'transparent',
    shadowColor: '#15131F',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F56900',
  },
  cardMc: { backgroundColor: '#C8000A' },
  cardPlain: { backgroundColor: '#5B21B6' },
  cover: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  arches: { position: 'absolute', left: 150, top: 64 },
  asapBadge: { backgroundColor: 'rgba(255,255,255,0.92)', maxWidth: 230 },
  monogram: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  monogramText: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  ftCard: {
    marginTop: 11,
    marginHorizontal: 20,
    borderRadius: 22,
    shadowColor: '#15131F',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  ftFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 22,
    overflow: 'hidden',
  },
  ftBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ftBadgeText: { color: '#15131F', fontFamily: 'Poppins_700Bold', fontSize: 12, lineHeight: 16 },
  ftBadgeMark: { position: 'absolute', top: 14, right: 16 },
  ftCopy: { paddingTop: 58, paddingHorizontal: 16, paddingBottom: 16 },
  ftTitle: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 22, letterSpacing: -0.4, lineHeight: 26 },
  ftSalary: { marginTop: 6, color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 20 },
  ftMeta: { marginTop: 2, color: 'rgba(255,255,255,0.92)', fontFamily: 'Poppins_500Medium', fontSize: 13 },
  liveBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#15131F',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingLeft: 9,
    paddingRight: 10,
    gap: 4,
  },
  liveDotWrap: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  liveHalo: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  liveBadgeText: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  asapBadgeText: { color: '#15131F', fontFamily: 'Poppins_700Bold', fontSize: 12, lineHeight: 16 },
  progressTrack: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 76,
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
    width: 48,
    height: 48,
    borderRadius: 15,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15131F',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  badgeMc: { backgroundColor: '#DA0F0F' },
  badgePlain: { backgroundColor: '#fff' },
  badgeImg: { width: 38, height: 38 },
  cardHit: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1 },
  cardCopy: { zIndex: 2 },
  role: {
    marginTop: 69,
    marginHorizontal: 16,
    marginRight: 18,
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 26,
    letterSpacing: -0.8,
    lineHeight: 34,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  netRow: {
    marginTop: 6,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  netLeft: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  infoHit: { marginLeft: 6, width: 16, height: 16, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  net: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.7,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  instantRow: {
    position: 'absolute',
    top: 114,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  instantEmoji: { fontSize: 14, marginRight: 1 },
  instantInline: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  instantText: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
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
  grossText: {
    color: '#fff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12,
    letterSpacing: -0.1,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cardFoot: { marginTop: 8, paddingHorizontal: 16, paddingBottom: 16 },
  arriveWrap: { alignItems: 'flex-end' },
  travelSlot: { width: 18, height: 16, alignItems: 'center', justifyContent: 'center' },
  pinSlot: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  arrive: {
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(21,19,31,0.62)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  bikeDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  bikeEmoji: { fontSize: 11, lineHeight: 14 },
  arriveEmoji: { fontSize: 14, marginRight: 3 },
  arriveText: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 12,
    lineHeight: 16,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  arriveTime: {
    marginLeft: 2,
    fontFamily: 'Poppins_700Bold',
    fontSize: 12,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bottomRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomRowFlush: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  place: {
    alignSelf: 'center',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.2)',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
  },
  placeText: { flexGrow: 1, flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  placeName: { flexShrink: 1 },
  placeKm: { flexShrink: 0 },
  placeLine: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  jump: {
    height: 32,
    borderRadius: 16,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    shadowColor: '#15131F',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    marginLeft: 'auto',
    flexShrink: 0,
    zIndex: 3,
  },
  jumpText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 13, lineHeight: 16 },
  placeWide: { width: 322, paddingRight: 6, letterSpacing: -0.25 },
  placeCompany: {
    flexShrink: 1,
    minWidth: 0,
    color: '#fff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  placeRest: {
    flexShrink: 0,
    color: '#fff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  placeTight: { letterSpacing: -0.25, fontSize: 12 },
  footerRow: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 13,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipsBox: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    overflow: 'visible',
    height: 28,
    justifyContent: 'center',
  },
  chipsInner: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
  },
  travelChip: {
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 3,
    flexShrink: 0,
  },
  travelEmoji: { fontSize: 14, lineHeight: 16 },
  travelText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 12, lineHeight: 14 },
  contract: {
    flexShrink: 0,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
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
  resetText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#7C3AED' },
  rows: { borderRadius: 18, backgroundColor: '#FAF8FF', borderWidth: 1, borderColor: '#EFEBF8', paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBF8',
  },
  rowLabelLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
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
  empty: { marginHorizontal: 20, marginTop: 24, padding: 18, borderRadius: 18, backgroundColor: '#fff' },
  emptyTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F' },
  emptyBody: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8A8799', marginTop: 4 },
  emptyIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: '#F4F0FE', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  emptyBtn: { marginTop: 12, alignSelf: 'flex-start', backgroundColor: '#7A2CF5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  emptyBtnText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 13 },
  emptyBtnGhost: { marginTop: 8, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8 },
  emptyBtnGhostText: { color: '#7C3AED', fontFamily: 'Poppins_700Bold', fontSize: 13 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  choice: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: '#F4F0FE' },
  choiceOn: { backgroundColor: '#E9D8FF', borderWidth: 1, borderColor: '#7A2CF5' },
  choiceText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#15131F' },
  choiceLabel: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#15131F', marginBottom: 8 },
  sheetSave: { backgroundColor: '#7A2CF5', borderRadius: 14, minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  sheetSaveText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 15 },
  contractBody: { fontFamily: 'Poppins_400Regular', fontSize: 14, lineHeight: 20, color: '#3A3748', marginTop: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#7A2CF5' },
  checkBoxOn: { backgroundColor: '#7A2CF5' },
});
