import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBackground, ScreenHeader } from '../../components/home/ScreenChrome';
import {
  InfoRow,
  MapThumb,
  PayWords,
  RequirementChips,
  SectionLabel,
  ShiftHero,
  ShiftPayCard,
  TravelPills,
} from '../../components/home/ShiftExperience';
import { useAmsterdamClock, useLiveQuote } from '../../components/home/useLiveQuote';
import { isDemoMode } from '../../lib/supabaseClient';
import { confirmOpenGoogleMaps, open9292 } from '../../components/home/placeLinks';
import { iconSlotStyle, poppinsTextStyle } from '../../components/home/poppinsAlign';
import { BrandLogo } from '../../components/home/BrandLogo';
import { AmberBolt } from '../../components/home/tabMarks';
import * as Location from 'expo-location';
import {
  fullTimeById,
  guideForRequirement,
  loadNotices,
  pushNotice,
  saveNotices,
  shiftFromCard,
  type HomeNotice,
} from '../../data/homeCatalog';
import {
  amsterdamClock,
  computeLivePay,
  demoLiveCards,
  spotsAppearance,
  formatDuration,
  formatEuro,
  formatEuroGroup,
  formatHM,
  formatPaidHours,
  parseHM,
  plannedArrival,
  type LiveCardInput,
} from '../../components/home/livePay';
import type { RootStackParamList } from '../../navigation/types';
import { getShot } from '../../shot/iosShot';
import { useApp } from '../../state/AppContext';
import type { Shift } from '../../types';
import { pickLibraryImage } from '../../utils/pickImage';
import { last4, workerIsVerified } from '../../utils/profileReady';
import { CheckMarkBox } from '../../components/CheckMarkBox';
import { PhoneField } from '../../components/PhoneField';
import { translateShiftTitle } from '../../i18n/shiftCopy';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const fixed = { allowFontScaling: false as const, maxFontSizeMultiplier: 1 as const };

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text {...fixed} {...props} />;
}

function Shell({
  title,
  children,
  footer,
  headerRight,
  center,
}: {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerRight?: React.ReactNode;
  center?: boolean;
}) {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <AppBackground />
      <ScreenHeader title={title} onBack={() => navigation.goBack()} right={headerRight} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: footer ? 24 : insets.bottom + 28,
          flexGrow: center ? 1 : undefined,
          justifyContent: center ? 'center' : undefined,
        }}
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View> : null}
    </View>
  );
}

function Primary({
  label,
  onPress,
  disabled,
  bolt,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  bolt?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40 }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }).start()}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={`primary-${label.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`}
    >
      <Animated.View style={{ transform: [{ scale }], opacity: disabled ? 0.45 : 1 }}>
        <LinearGradient colors={['#7C3AED', '#A78BFA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primary}>
          <View style={styles.primaryRow}>
            <Tx style={[styles.primaryText, poppinsTextStyle(16)]}>{label}</Tx>
            {bolt ? (
              <View style={iconSlotStyle(16)}>
                <AmberBolt fontSize={16} />
              </View>
            ) : (
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            )}
          </View>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

function Secondary({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.secondary} accessibilityRole="button" accessibilityLabel={label} testID={`secondary-${label.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`}>
      <Tx style={styles.secondaryText}>{label}</Tx>
    </Pressable>
  );
}

/** Amsterdam wall-clock time today, as a UTC timestamp. */
function amsterdamWallMs(totalMin: number, base = new Date()): number {
  const clock = ((Math.floor(totalMin) % 1440) + 1440) % 1440;
  const hours = Math.floor(clock / 60);
  const minutes = clock % 60;
  const day = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(base);
  const num = (type: string) => Number(day.find((part) => part.type === type)?.value);
  const guess = Date.UTC(num('year'), num('month') - 1, num('day'), hours, minutes, 0);
  const shown = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(guess));
  const sn = (type: string) => Number(shown.find((part) => part.type === type)?.value);
  const asShown = Date.UTC(sn('year'), sn('month') - 1, sn('day'), sn('hour'), sn('minute'), sn('second'));
  return guess - (asShown - guess);
}

function workedLabel(mins: number): string {
  return formatPaidHours(mins / 60);
}

function cardFromShift(shift: Shift, language: 'en' | 'nl' | 'ro' | 'hu' | 'pl'): LiveCardInput {
  const demo = demoLiveCards(amsterdamClock().minutes, language).find((item) => item.id === shift.id);
  if (demo) return demo;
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
    distanceKm: km,
    rate: shift.hourlyRate,
    netRatio: 0.85,
    teamStart: shift.startTime,
    end: shift.endTime,
    walkMin: Math.max(1, Math.round(km * 12)),
    bikeMin: Math.max(1, Math.round(km * 3)),
    carMin: Math.max(1, Math.round(km * 0.77)),
    breakMin: shift.breakMinutes || 30,
    eor: shift.workMode === 'direct' ? name : 'Tempo-Team',
    variant,
    requirements: shift.requirements[language],
  };
}

function noticeWhen(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function noticeCompany(kind: HomeNotice['kind']): string {
  if (kind === 'pay') return "McDonald's";
  if (kind === 'contract') return 'PostNL';
  return 'PostNL';
}

function noticeDetail(item: HomeNotice): string {
  if (item.kind === 'pay') {
    return `${item.body} The employer set the money aside before the shift. 90% is the wage advance on your IBAN. The rest stays on the payslip and is paid with payroll. The amount in the app is an estimate until the payslip is final.`;
  }
  if (item.kind === 'contract') {
    return `${item.body} Extra Shift is the platform, not your employer. The employer of record is the agency or the company named on the contract. Each new shift still needs its own short contract before you join.`;
  }
  return `${item.body} Open a live card for the current pay, the arrive time and the contract. Rates start at €14,99.`;
}

export const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { state } = useApp();
  const [items, setItems] = useState<HomeNotice[]>([]);
  useEffect(() => {
    loadNotices().then(setItems).catch(() => {});
  }, []);

  const update = (next: HomeNotice[]) => {
    setItems(next);
    saveNotices(next).catch(() => {});
  };

  return (
    <Shell
      title="Notifications"
      headerRight={
        <Pressable onPress={() => update(items.map((item) => ({ ...item, read: true })))} hitSlop={8} style={({ pressed }) => pressed && { opacity: 0.6 }}>
          <Tx style={styles.headerAction}>{state.language === 'nl' ? 'Alles als gelezen' : 'Mark all as read'}</Tx>
        </Pressable>
      }
    >
      {items.length === 0 ? (
        <View style={styles.noticeEmpty}>
          <Tx style={styles.cardTitle}>You're up to date</Tx>
          <Tx style={styles.body}>New shifts, contracts and pay land here.</Tx>
        </View>
      ) : null}
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => navigation.navigate('NotificationDetail', { noticeId: item.id })}
          style={[styles.noticeCard, !item.read && styles.noticeUnread, { marginBottom: 12 }]}
        >
          <BrandLogo name={noticeCompany(item.kind)} size={44} />
          <View style={{ flex: 1 }}>
            <Tx style={styles.cardTitle}>{item.title}</Tx>
            <Tx style={styles.noticePreview}>{item.body}</Tx>
          </View>
          <View style={styles.noticeMeta}>
            <Tx style={styles.noticeTime}>{noticeWhen(item.at)}</Tx>
            {!item.read ? <View style={styles.noticeDot} /> : null}
          </View>
        </Pressable>
      ))}
    </Shell>
  );
};

export const NotificationDetailScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'NotificationDetail'>>();
  const [item, setItem] = useState<HomeNotice | null>(null);
  useEffect(() => {
    loadNotices().then((items) => {
      const found = items.find((row) => row.id === route.params.noticeId) || null;
      setItem(found);
      if (found && !found.read) {
        saveNotices(items.map((row) => (row.id === found.id ? { ...row, read: true } : row))).catch(() => {});
      }
    }).catch(() => {});
  }, [route.params.noticeId]);
  const company = noticeCompany(item?.kind || 'live');
  const { state } = useApp();
  const liveSession = Boolean(state.sessionEmail) && !isDemoMode;
  const card = liveSession
    ? undefined
    : demoLiveCards(amsterdamClock().minutes, state.language).find((row) => row.company === company) || demoLiveCards(amsterdamClock().minutes, state.language)[0];
  const pay = card ? computeLivePay(card, amsterdamClock().minutes) : null;
  const openShift = () => {
    if (!card) return;
    navigation.navigate('HomeShift', { shiftId: card.shiftId || card.id });
  };
  return (
    <Shell
      title="Notification"
      footer={<Primary label="View shift" onPress={openShift} />}
    >
      <View style={styles.noticeHero}>
        <BrandLogo name={company} size={72} />
        <Tx style={styles.noticeTitle}>{item?.title || 'Notification'}</Tx>
        <Tx style={styles.noticeTime}>{item ? noticeWhen(item.at) : ''}</Tx>
      </View>
      <View style={styles.card}>
        <Tx style={styles.body}>{item ? noticeDetail(item) : 'This notification is no longer here.'}</Tx>
      </View>
      {card && pay ? (
        <Pressable onPress={openShift} style={styles.noticeShift}>
          <BrandLogo name={card.company} size={40} />
          <View style={{ flex: 1 }}>
            <Tx style={styles.cardTitle}>{card.title}</Tx>
            <Tx style={styles.noticePreview}>€{pay.net} net · {formatHM(parseHM(card.teamStart))}–{formatHM(parseHM(card.end))}</Tx>
            <Tx style={styles.noticePreview}>{card.company} · {card.city}</Tx>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#7C3AED" />
        </Pressable>
      ) : null}
    </Shell>
  );
};

const EXPLAINER: Array<{ icon: keyof typeof Ionicons.glyphMap; title: string; body: string }> = [
  {
    icon: 'business-outline',
    title: 'Extra Shift is the platform',
    body: 'You are employed by an agency or directly by the company. Extra Shift does not employ you. The app is free for workers.',
  },
  {
    icon: 'document-text-outline',
    title: 'Contract',
    body: 'You sign one framework contract in the app (ID, BSN, IBAN). Each shift then gets a short contract before you join. No phone call.',
  },
  {
    icon: 'cash-outline',
    title: 'Pay',
    body: 'The minimum rate is €14,99 per hour. The employer sets the money aside first. After the shift you receive 90% straight away. The rest follows with payroll.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Taxes and insurance',
    body: 'The employer withholds wage tax. Insurance sits with the employment contract, not with Extra Shift. The net on a card is an estimate.',
  },
  {
    icon: 'time-outline',
    title: 'Breaks and hours',
    body: 'The company sets the break. A shift cannot run longer than 12 hours. Pay starts when you can arrive, rounded up to the next quarter hour, and runs until the shift ends.',
  },
];

export const ContractExplainerScreen: React.FC = () => (
  <Shell title="Contracts and pay">
    <View style={styles.explainHero}>
      <Tx style={styles.explainKicker}>Every shift</Tx>
      <Tx style={styles.explainTitle}>A contract before you start</Tx>
      <Tx style={styles.explainBody}>You see the employer, the hours and the pay before you join. Extra Shift never employs you.</Tx>
    </View>
    {EXPLAINER.map((item, index) => (
      <View key={item.title} style={styles.explainStep}>
        <View style={styles.explainIndex}>
          <Tx style={styles.explainIndexText}>{index + 1}</Tx>
        </View>
        <View style={{ flex: 1 }}>
          <Tx style={styles.cardTitle}>{item.title}</Tx>
          <Tx style={styles.body}>{item.body}</Tx>
        </View>
      </View>
    ))}
  </Shell>
);

export const InstantPayHelpScreen: React.FC = () => {
  const { state } = useApp();
  const slips = state.applications.filter(
    (app) => app.status === 'submitted' || app.status === 'approved' || app.status === 'paid'
  );
  return (
    <Shell title="Instant pay">
      <View style={styles.card}>
        <Tx style={styles.cardTitle}>How it works</Tx>
        <Tx style={styles.body}>
          The employer sets the money aside before you start. When you check out, 90% goes to your IBAN. The rest stays on the payslip.
        </Tx>
        <View style={styles.ibanRow}>
          <Ionicons name="card-outline" size={18} color="#7C3AED" />
          <Tx style={styles.ibanText}>{state.profile.iban || 'Add an IBAN on Profile'}</Tx>
        </View>
      </View>
      <Tx style={styles.sectionLabel}>Payslips</Tx>
      {slips.length === 0 ? (
        <View style={styles.card}>
          <Tx style={styles.body}>No payslips yet. They appear after you check out.</Tx>
        </View>
      ) : null}
      {slips.map((app) => {
        const shift = state.shifts.find((item) => item.id === app.shiftId);
        const gross = app.grossEarnings ?? 0;
        const instant = Math.round(gross * 0.9);
        return (
          <View key={app.id} style={styles.card}>
            <Tx style={styles.cardTitle}>{shift?.title.en ?? 'Shift'}</Tx>
            <Tx style={styles.meta}>{shift?.companyName} · {app.status}</Tx>
            <Tx style={styles.payLine}>€{instant} paid · {formatEuro(Math.max(0, gross - instant))} on the payslip</Tx>
          </View>
        );
      })}
    </Shell>
  );
};

const FAQ: Array<{ q: string; a: string; qNl: string; aNl: string }> = [
  {
    q: 'How do shifts work?',
    qNl: 'Hoe werken shifts?',
    a: 'Open a live, ASAP or full-time shift, read the pay and the contract, then tap Jump in. You sign that shift’s contract and go to the address. Verification can be done earlier and is not required to join.',
    aNl: 'Open een live, ASAP of vaste shift, lees de betaling en het contract, en tik op Jump in. Je tekent het contract van die shift en gaat naar het adres. Verificatie kan eerder en is niet nodig om mee te doen.',
  },
  {
    q: 'Contract, tax and insurance',
    qNl: 'Contract, belasting en verzekering',
    a: 'Every shift comes with a contract. You are employed by the company or the agency on that contract. Wage tax is withheld and insurance sits with the employment. Extra Shift is the platform.',
    aNl: 'Elke shift heeft een contract. Je werkt voor het bedrijf of het bureau op dat contract. Loonbelasting wordt ingehouden en de verzekering hoort bij het dienstverband. Extra Shift is het platform.',
  },
  {
    q: 'Pay and the instant advance',
    qNl: 'Betaling en het directe voorschot',
    a: 'Net is an estimate after wage tax. After check-out the hours wait for employer approval. Only then can 90% be requested as Instant Payment. The other 10% follows with the payslip. The Extra Shift fee is €0,00.',
    aNl: 'Netto is een schatting na loonbelasting. Na uitchecken wachten de uren op goedkeuring van de werkgever. Pas daarna kun je 90% als Instant Payment aanvragen. De andere 10% volgt met de loonstrook. De Extra Shift-fee is €0,00.',
  },
  {
    q: 'IBAN',
    qNl: 'IBAN',
    a: 'You add your IBAN when you register. Afterwards you change it from the IBAN row. That change is a request Extra Shift approves, and the account must be in the same name.',
    aNl: 'Je vult je IBAN in bij je registratie. Daarna wijzig je hem via de IBAN-rij. Die wijziging is een verzoek dat Extra Shift goedkeurt, en de rekening moet op dezelfde naam staan.',
  },
  {
    q: 'Verification',
    qNl: 'Verificatie',
    a: 'Identity verification is required before you can book. Submit your ID, BSN and right to work from Profile. Booking stays closed while the review is pending.',
    aNl: 'Identiteitsverificatie is verplicht voordat je boekt. Dien je ID, BSN en werkrecht in via Profiel. Boeken blijft dicht zolang de controle loopt.',
  },
  {
    q: 'Cancelling',
    qNl: 'Annuleren',
    a: 'Cancel from the shift you joined, before it starts. If it has already started, write to ES Support.',
    aNl: 'Annuleer via de shift waar je je voor hebt aangemeld, voordat die begint. Is de shift al begonnen, schrijf dan ES Support.',
  },
  {
    q: 'Contact support',
    qNl: 'Contact met support',
    a: 'Open ES Support for the assistant or a message to an agent, or email info@extrashift.nl.',
    aNl: 'Open ES Support voor de assistent of een bericht aan een medewerker, of mail info@extrashift.nl.',
  },
];

export const FaqScreen: React.FC = () => {
  const { state } = useApp();
  const nl = state.language === 'nl';
  return (
    <Shell title={nl ? 'Hulp' : 'Help'}>
      {FAQ.map((item) => (
        <View key={item.q} style={styles.card}>
          <Tx style={styles.cardTitle}>{nl ? item.qNl : item.q}</Tx>
          <Tx style={styles.body}>{nl ? item.aNl : item.a}</Tx>
        </View>
      ))}
    </Shell>
  );
};

export const CertificateGuideScreen: React.FC = () => {
  const route = useRoute<RouteProp<RootStackParamList, 'CertificateGuide'>>();
  const guide = guideForRequirement(route.params.cert) ?? {
    cert: route.params.cert,
    course: route.params.cert,
    duration: 'Ask the agency',
    cost: 'Varies',
    body: 'This shift lists a requirement. Ask the employer or agency which course they accept.',
  };
  return (
    <Shell title={guide.cert}>
      <View style={styles.card}>
        <Tx style={styles.cardTitle}>{guide.course}</Tx>
        <View style={styles.statRow}>
          <View style={styles.stat}>
            <Tx style={styles.meta}>Duration</Tx>
            <Tx style={styles.statValue}>{guide.duration}</Tx>
          </View>
          <View style={styles.stat}>
            <Tx style={styles.meta}>Cost</Tx>
            <Tx style={styles.statValue}>{guide.cost}</Tx>
          </View>
        </View>
        <Tx style={styles.body}>{guide.body}</Tx>
      </View>
    </Shell>
  );
};

export const FullTimeDetailScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'FullTimeDetail'>>();
  const job = fullTimeById(route.params.jobId);
  if (!job) {
    return (
      <Shell title="Job">
        <Tx style={styles.body}>This job is no longer listed.</Tx>
      </Shell>
    );
  }
  return (
    <Shell
      title={job.title}
      footer={<Primary label="Message the agency" onPress={() => navigation.navigate('Messages')} />}
    >
      <View style={styles.salaryCard}>
        <Tx style={styles.salaryKicker} numberOfLines={1}>{job.company} · {job.city}</Tx>
        <Tx style={styles.salary}>{formatEuroGroup(job.salaryMonth)}</Tx>
        <Tx style={styles.salarySub}>per month · {job.hoursWeek} h/week</Tx>
      </View>
      <View style={styles.card}>
        <Tx style={styles.cardTitle}>{job.contractType}</Tx>
        <Tx style={styles.body}>Via {job.agency}. {job.summary}</Tx>
      </View>
      <Tx style={styles.jobBlurb}>{job.summary}</Tx>
      <MapThumb address={job.address} />
      <Pressable onPress={() => open9292(job.address)} style={styles.linkRow}>
        <Tx style={styles.linkText}>9292 public transport</Tx>
      </Pressable>
      <Pressable onPress={() => navigation.navigate('CompanyPublic', { companyName: job.company })} style={styles.linkRow}>
        <Tx style={styles.linkText}>More from {job.company}</Tx>
      </Pressable>
      <Pressable onPress={() => navigation.navigate('ContractExplainer')} style={styles.linkRow}>
        <Ionicons name="document-text-outline" size={18} color="#7C3AED" />
        <Tx style={styles.linkText}>How this contract works</Tx>
        <Ionicons name="chevron-forward" size={16} color="#8A8799" />
      </Pressable>
    </Shell>
  );
};

function useShift(shiftId: string | undefined) {
  const { state } = useApp();
  return useMemo(() => {
    const stored = state.shifts.find((item) => item.id === shiftId);
    if (stored || !shiftId) return stored;
    if (state.sessionEmail && !isDemoMode) return undefined;
    const card = demoLiveCards(amsterdamClock().minutes, state.language).find((item) => item.id === shiftId);
    return card ? shiftFromCard(card) : undefined;
  }, [state.shifts, shiftId, state.language]);
}

function tasksFor(title: string, nl = false): string[] {
  const text = title.toLowerCase();
  if (/ept|pallet|reach/.test(text)) {
    return nl
      ? ['Verplaats pallets met een elektrische palletwagen', 'Laad en los vrachtwagens', 'Houd de gangpaden vrij', 'Volg de veiligheidsregels op locatie']
      : ['Move pallets with an electric pallet truck', 'Load and unload trucks', 'Keep the aisles clear', 'Follow the site safety rules'];
  }
  if (/kitchen|crew|barista/.test(text)) {
    return nl
      ? ['Neem bestellingen aan en pak maaltijden in', 'Houd de balie en de keuken schoon', 'Vul bij tijdens de drukte', 'Draag het station over aan het eind']
      : ['Take orders and pack meals', 'Keep the counter and kitchen clean', 'Restock during the rush', 'Hand off the station at the end'];
  }
  if (/parcel|sorter|warehouse/.test(text)) {
    return nl
      ? ['Sorteer pakketten naar de juiste baan', 'Scan labels terwijl ze voorbijkomen', 'Los vastlopers op de band op', 'Houd je baan netjes']
      : ['Sort parcels onto the right lane', 'Scan labels as they pass', 'Clear jams on the belt', 'Keep your lane tidy'];
  }
  return nl
    ? ['Volg de teamleider op locatie', 'Doe de taken die zij geven', 'Neem de pauze die het bedrijf instelt', 'Check uit in de app als je klaar bent']
    : ['Follow the team lead on site', 'Do the tasks they assign', 'Take the break the company sets', 'Check out in the app when you finish'];
}

function jobSlots(card: { id: string; shiftId?: string; teamStart: string; end: string; spotsLeft?: number }, nowMinutes: number) {
  const shiftId = card.shiftId || card.id;
  const start = parseHM(card.teamStart);
  const end = parseHM(card.end);
  const overnight = end <= start;
  const slots = [];
  if (overnight || end > nowMinutes) {
    slots.push({ id: `${shiftId}-today`, dateLabel: 'Today', start: card.teamStart, end: card.end, spots: card.spotsLeft ?? 1 });
  }
  slots.push({ id: `${shiftId}-tomorrow`, dateLabel: 'Tomorrow', start: card.teamStart, end: card.end, spots: card.spotsLeft ?? 1 });
  return slots;
}

export const HomeShiftScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'HomeShift'>>();
  const { state } = useApp();
  const shift = useShift(route.params.shiftId);
  const clock = useAmsterdamClock().minutes;
  const card = useMemo(
    () => (shift ? cardFromShift(shift, state.language) : null),
    [shift, state.language, Math.floor(clock / 30)]
  );
  const live = useLiveQuote(card);
  const [trip, setTrip] = useState<'walk' | 'bike' | 'car' | 'transit' | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  if (!shift || !card || !live) {
    return (
      <Shell title="Shift">
        <View style={styles.card}>
          <Tx style={styles.cardTitle}>This shift is no longer available</Tx>
          <Tx style={styles.body}>Go back to the live list and pick another one.</Tx>
        </View>
      </Shell>
    );
  }
  const address = card.address || shift.address;
  const slots = jobSlots(card, clock);
  const slot = slots.find((item) => item.id === slotId) || slots[0];
  if (!slot) {
    return (
      <Shell title="Shift">
        <View style={styles.card}>
          <Tx style={styles.cardTitle}>This shift is no longer available</Tx>
          <Tx style={styles.body}>Go back to the live list and pick another one.</Tx>
        </View>
      </Shell>
    );
  }
  const dates = [...new Set(slots.map((item) => item.dateLabel))];
  const mode = trip ?? live.mode;
  const travelMin = mode === 'walk' ? card.walkMin : mode === 'bike' ? card.bikeMin : mode === 'car' ? card.carMin : Math.max(8, Math.round(card.distanceKm * 3));
  const shiftStart = parseHM(slot.start);
  const arriveAt = plannedArrival(shiftStart, travelMin);
  const chosen = { ...card, teamStart: slot.start, end: slot.end, shiftId: card.shiftId || card.id };
  return (
    <View style={[styles.screen, { minHeight: 0 }]}>
      <AppBackground />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280, backgroundColor: '#1A120C' }} />
      <ScrollView
        style={{ flex: 1, minHeight: 0 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={{ paddingBottom: 28 }}
        ref={(node) => {
          if (getShot()?.screen === 'travel') {
            setTimeout(() => node?.scrollTo({ y: 640, animated: false }), 700);
          }
        }}
      >
        <ShiftHero
          card={card}
          pay={live}
          onBack={() => navigation.goBack()}
          onInfo={() => navigation.navigate('PaySheet', { card })}
          onLogo={() => navigation.navigate('CompanyPublic', { companyName: card.company })}
        />
        <View style={styles.detailSheet}>
          <ShiftPayCard
            card={{ ...card, spotsLeft: slot.spots }}
            when={`${slot.start}–${slot.end}`}
            spots={`${slot.spots} ${state.language === 'nl' ? 'plekken vrij' : 'spots left'}`}
            onInfo={() => navigation.navigate('PaySheet', { card })}
          />
        <View style={styles.detailBody}>
          <Tx style={styles.listingHeading}>{state.language === 'nl' ? 'Kies je shift' : 'Choose your shift'}</Tx>
          <View style={styles.listingDays}>
            {dates.map((date) => {
              const on = slot.dateLabel === date;
              const label = state.language === 'nl'
                ? ({ Today: 'Vandaag', Tomorrow: 'Morgen', Wed: 'Wo', Thu: 'Do', Fri: 'Vr' } as Record<string, string>)[date] || date
                : date;
              return (
                <Pressable key={date} onPress={() => setSlotId(slots.find((item) => item.dateLabel === date)?.id || null)} style={({ pressed }) => [styles.dateChip, on && styles.dateChipOn, pressed && { opacity: 0.86 }]}>
                  <Tx style={[styles.dateChipText, on && styles.dateChipTextOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>{label}</Tx>
                </Pressable>
              );
            })}
          </View>
          {slots.filter((item) => item.dateLabel === slot.dateLabel).map((item) => {
            const on = item.id === slot.id;
            return (
              <Pressable key={item.id} onPress={() => setSlotId(item.id)} style={({ pressed }) => [styles.slotRow, on && styles.slotOn, pressed && { opacity: 0.86 }]}>
                <Tx style={styles.slotTime}>{item.start} – {item.end}</Tx>
                <Tx style={[styles.slotSpots, { color: spotsAppearance(item.spots).color }]}>{item.spots} {state.language === 'nl' ? 'plekken vrij' : 'spots left'}</Tx>
              </Pressable>
            );
          })}
          <Tx style={styles.listingHeading}>{state.language === 'nl' ? 'Wat je doet' : "What you'll do"}</Tx>
          <View style={styles.listingCard}>
            {tasksFor(card.title, state.language === 'nl').map((task) => (
              <View key={task} style={styles.taskRow}>
                <View style={styles.taskMark} />
                <Tx style={styles.taskText}>{task}</Tx>
              </View>
            ))}
          </View>
          <Tx style={styles.listingHeading}>{state.language === 'nl' ? 'Voorwaarden' : 'Requirements'}</Tx>
          <RequirementChips
            items={(card.requirements ?? ['18+ Years']).map((item) => {
              if (state.language !== 'nl') return item;
              if (/18\+/.test(item)) return '18+ jaar';
              if (/safety shoe/i.test(item)) return 'S3 veiligheidsschoenen';
              if (/haccp|hygiene/i.test(item)) return 'Voedselhygiëne / HACCP';
              return item;
            })}
            onPress={(item) => {
              const guide = guideForRequirement(item);
              if (guide) navigation.navigate('CertificateGuide', { cert: guide.cert });
            }}
          />
          <Tx style={styles.listingHeading}>{state.language === 'nl' ? 'Deze shift' : 'This shift'}</Tx>
          <View style={styles.listingCard}>
            <InfoRow icon="time-outline" label={state.language === 'nl' ? 'Shiftijd' : 'Shift time'} value={`${slot.start} – ${slot.end}`} />
            <InfoRow icon="cafe-outline" label={state.language === 'nl' ? 'Pauze' : 'Break'} value={`${card.breakMin} min`} />
            <InfoRow icon="navigate-outline" label={state.language === 'nl' ? 'Aankomst' : 'Arrive'} value={`${formatHM(arriveAt)} · ${mode === 'transit' ? '9292' : mode === 'walk' ? (state.language === 'nl' ? 'lopen' : 'walk') : mode === 'bike' ? (state.language === 'nl' ? 'fiets' : 'bike') : (state.language === 'nl' ? 'auto' : 'car')}`} />
          </View>
          <MapThumb address={address} />
          <Tx style={styles.listingHeading}>{state.language === 'nl' ? 'Hoe je er komt' : 'How to get there'}</Tx>
          <TravelPills card={card} selected={mode} onSelect={setTrip} address={address} />
          <View style={styles.routeSummary}>
            <Tx style={styles.routeSummaryText}>
              {mode === 'transit' ? '9292' : mode === 'walk' ? (state.language === 'nl' ? 'Lopen' : 'Walk') : mode === 'bike' ? (state.language === 'nl' ? 'Fiets' : 'Bike') : (state.language === 'nl' ? 'Auto' : 'Car')}
              {` · ${card.distanceKm.toFixed(1).replace('.', ',')} km · ${formatDuration(travelMin)}`}
            </Tx>
          </View>
          <Pressable
            onPress={() => confirmOpenGoogleMaps(address, mode === 'transit' ? 'car' : mode, state.language)}
            style={({ pressed }) => [styles.mapsBtn, pressed && { opacity: 0.86, transform: [{ scale: 0.985 }] }]}
            accessibilityRole="button"
          >
            <Ionicons name="map-outline" size={18} color="#5B21B6" />
            <Tx style={styles.mapsBtnText}>{state.language === 'nl' ? 'Open in Google Maps' : 'Open in Google Maps'}</Tx>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('CompanyPublic', { companyName: card.company })} style={({ pressed }) => [styles.linkRow, styles.listingLink, pressed && { opacity: 0.86 }]}>
            <BrandLogo name={card.company} size={28} />
            <Tx style={styles.linkText}>{state.language === 'nl' ? `Meer van ${card.company}` : `More from ${card.company}`}</Tx>
            <Ionicons name="chevron-forward" size={16} color="#8A8799" />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('ContractExplainer')} style={({ pressed }) => [styles.linkRow, styles.listingLink, pressed && { opacity: 0.86 }]}>
            <Ionicons name="document-text-outline" size={18} color="#7C3AED" />
            <Tx style={styles.linkText}>{state.language === 'nl' ? `Contract en betaling · in dienst bij ${card.eor}` : `Contract and pay · employed by ${card.eor}`}</Tx>
            <Ionicons name="chevron-forward" size={16} color="#8A8799" />
          </Pressable>
        </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Primary
          label={state.language === 'nl' ? 'Doe mee' : 'Jump in'}
          bolt
          onPress={() => {
            if (!workerIsVerified(state.profile)) {
              navigation.navigate('ProfilePage', { page: 'identity' });
              return;
            }
            navigation.navigate('JumpIn', { card: chosen });
          }}
        />
      </View>
    </View>
  );
};

export const ContractPreviewScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ContractPreview'>>();
  const { state, joinShiftNow } = useApp();
  const shift = useShift(route.params.shiftId);
  const card = useMemo(() => (shift ? cardFromShift(shift, state.language) : null), [shift, state.language]);
  const live = useLiveQuote(card);
  const [agreed, setAgreed] = useState(getShot()?.screen === 'contract');
  if (!shift) {
    return (
      <Shell title={state.language === 'nl' ? 'Contract' : 'Contract'}>
        <View style={styles.card}><Tx style={styles.body}>{state.language === 'nl' ? 'Shift niet gevonden.' : 'Shift not found.'}</Tx></View>
      </Shell>
    );
  }
  const nl = state.language === 'nl';
  const sign = () => {
    if (!agreed) return;
    const applicationId = joinShiftNow(shift);
    if (!applicationId) return;
    pushNotice({
      id: `n-${applicationId}`,
      kind: 'contract',
      title: nl ? 'Contract getekend' : 'Contract signed',
      body: nl
        ? `${shift.title.nl || shift.title.en} bij ${shift.companyName}. Je bent in dienst bij het bureau of het bedrijf op het contract.`
        : `${shift.title.en} at ${shift.companyName}. You are employed by the agency or company on the contract.`,
      at: new Date().toISOString(),
      read: false,
    }).catch(() => {});
    navigation.navigate('YoureIn', { shiftId: shift.id, applicationId });
  };
  return (
    <Shell title={nl ? 'Shiftcontract' : 'Shift contract'} footer={<Primary label={nl ? 'Tekenen en doorgaan' : 'Sign and continue'} onPress={sign} disabled={!agreed} />}>
      <View style={styles.card}>
        <Tx style={styles.cardTitle}>{nl ? (shift.title.nl || shift.title.en) : shift.title.en}</Tx>
        <Tx style={styles.body}>
          {nl
            ? `Korte opdracht bij ${shift.companyName}. De werkgever is het bureau of het bedrijf op deze shift, niet Extra Shift. De pauze is ${shift.breakMinutes} minuten. De shift eindigt om ${shift.endTime} en duurt nooit langer dan 12 uur.`
            : `Short assignment at ${shift.companyName}. The employer is the agency or the company on this shift, not Extra Shift. The break is ${shift.breakMinutes} minutes. The shift ends at ${shift.endTime} and cannot run longer than 12 hours.`}
        </Tx>
      </View>
      {live ? <PayWords pay={live} /> : null}
      <Pressable onPress={() => setAgreed((value) => !value)} style={styles.checkRow}>
        <CheckMarkBox checked={agreed} />
        <Tx style={styles.checkLabel}>{nl ? 'Ik heb dit contract gelezen en ik teken het.' : 'I have read this contract and I sign it.'}</Tx>
      </Pressable>
    </Shell>
  );
};

export const JoinOnboardingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'JoinOnboarding'>>();
  const { state, updateProfile, submitVerification } = useApp();
  const shift = useShift(route.params.shiftId);
  const [name, setName] = useState(state.profile.fullName);
  const [phone, setPhone] = useState(state.profile.phone);
  const [iban, setIban] = useState(state.profile.iban);
  const [bsn, setBsn] = useState('');
  const [photo, setPhoto] = useState(state.profile.idPhotoUri);
  const [signed, setSigned] = useState(Boolean(state.profile.frameworkSigned));

  const save = () => {
    if (name.trim().length < 2 || phone.trim().length < 8 || iban.replace(/\s/g, '').length < 8) return;
    if (!photo || !signed) return;
    updateProfile({
      fullName: name.trim(),
      phone: phone.trim(),
      iban: iban.trim(),
      frameworkSigned: true,
    });
    void submitVerification({
      bsnLast4: state.profile.bsnLast4 || '',
      rightToWorkNl: true,
      idPhotoUri: photo,
    });
    navigation.navigate('ProfilePage', { page: 'identity' });
  };

  return (
    <Shell title="Before you join" footer={<Primary label={shift ? 'Save and join' : 'Save documents'} onPress={save} />}>
      <View style={styles.card}>
        <Tx style={styles.body}>These details stay on this phone. Only the last 4 digits of your BSN are kept.</Tx>
        <Field label="Full name" value={name} onChangeText={setName} />
        <View style={{ marginTop: 10 }}>
          <Tx style={styles.meta}>Phone</Tx>
          <PhoneField value={phone} onChange={setPhone} language={state.language} />
        </View>
        <Field label="IBAN" value={iban} onChangeText={setIban} autoCapitalize="characters" />
        <Tx style={styles.body}>A BSN is not collected before employment. Identity is checked with Persona.</Tx>
      </View>
      <Pressable
        onPress={async () => {
          const uri = await pickLibraryImage([3, 2], 0.7, 'Photo access', 'Allow a photo of your ID so the contract can be signed.');
          if (uri) setPhoto(uri);
        }}
        style={styles.linkRow}
      >
        <Ionicons name={photo ? 'checkmark-circle' : 'camera-outline'} size={18} color="#7C3AED" />
        <Tx style={styles.linkText}>{photo ? 'ID photo added' : 'Upload ID photo'}</Tx>
      </Pressable>
      <Pressable onPress={() => setSigned((value) => !value)} style={styles.checkRow}>
        <CheckMarkBox checked={signed} />
        <Tx style={styles.checkLabel}>I sign the framework employment contract.</Tx>
      </Pressable>
    </Shell>
  );
};

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const { label, ...input } = props;
  return (
    <View style={{ marginTop: 10 }}>
      <Tx style={styles.meta}>{label}</Tx>
      <TextInput {...input} style={styles.input} placeholderTextColor="#8A8799" />
    </View>
  );
}

export const YoureInScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'YoureIn'>>();
  const { state } = useApp();
  const shift = useShift(route.params.shiftId);
  const card = useMemo(() => (shift ? cardFromShift(shift, state.language) : null), [shift, state.language]);
  const live = useLiveQuote(card);
  return (
    <Shell title={state.language === 'nl' ? 'Geboekt' : 'Booked'} footer={<Primary label={state.language === 'nl' ? 'Check in als je er bent' : 'Check in when you arrive'} onPress={() => navigation.navigate('CheckIn', route.params)} />}>
      <View style={styles.successMark}>
        <Ionicons name="checkmark" size={28} color="#fff" />
      </View>
      <Tx style={styles.successTitle}>{shift?.title.en ?? 'Shift booked'}</Tx>
      <Tx style={styles.body}>
        {state.language === 'nl'
          ? 'Je shift staat op Geboekt / Aankomend. Er is nog geen geld bijgeschreven. Check in als je op locatie bent.'
          : 'This shift is Booked / Upcoming. No money is credited yet. Check in when you arrive at the location.'}
      </Tx>
      {live ? (
        <View style={styles.card}>
          <Tx style={styles.cardTitle}>Arrive at {formatHM(live.arriveMin)}</Tx>
          <Tx style={styles.payLine}>€{live.net} net · €{live.instant} after employer approval</Tx>
        </View>
      ) : null}
      {shift?.address ? <MapThumb address={shift.address} /> : null}
    </Shell>
  );
};

export const CheckInScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'CheckIn'>>();
  const { state, checkInShift } = useApp();
  const nl = state.language === 'nl';
  const shift = useShift(route.params.shiftId);
  const [note, setNote] = useState(nl ? 'We gebruiken je locatie alleen om te bevestigen dat je op de shift bent.' : 'We use your location only to confirm you are at the shift.');
  const [manual, setManual] = useState(false);

  const go = () => {
    checkInShift(route.params.applicationId);
    navigation.navigate('SafetyBriefing', route.params);
  };

  const locate = async () => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setNote(nl ? 'Locatie staat uit. Als je op het adres bent, kun je nog steeds inchecken.' : 'Location is off. If you are at the address you can still check in.');
        setManual(true);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setNote(nl ? `Locatie ontvangen (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}).` : `Location received (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}).`);
      go();
    } catch {
      setNote(nl ? 'Locatie is hier niet beschikbaar. Check in als je op locatie bent.' : 'Location is unavailable here. Check in if you are on site.');
      setManual(true);
    }
  };

  const card = useMemo(() => (shift ? cardFromShift(shift, state.language) : null), [shift, state.language]);
  const live = useLiveQuote(card);
  return (
    <Shell
      title={nl ? 'Inchecken' : 'Check in'}
      center
      footer={
        <View style={{ gap: 8 }}>
          <Primary label={nl ? 'Gebruik mijn locatie' : 'Use my location'} onPress={locate} />
          {manual ? (
            <Pressable onPress={go} style={styles.linkRow} accessibilityRole="button">
              <Tx style={styles.linkText}>{nl ? 'Ik ben op locatie' : 'I am at the location'}</Tx>
            </Pressable>
          ) : null}
        </View>
      }
    >
      <View style={styles.heroIcon}>
        <Ionicons name="location" size={42} color="#7C3AED" />
      </View>
      <Tx style={styles.heroHeading}>{shift ? (nl ? (shift.title.nl || shift.title.en) : shift.title.en) : (nl ? 'Deze shift' : 'This shift')}</Tx>
      <Tx style={styles.heroSub}>{shift?.companyName}</Tx>
      <View style={styles.card}>
        <InfoRow icon="time-outline" label={nl ? 'Aankomst' : 'Arrive'} value={live ? formatHM(live.arriveMin) : (nl ? 'Als je er bent' : 'When you get there')} />
        <InfoRow icon="navigate-outline" label={nl ? 'Afstand' : 'Distance'} value={shift ? `${shift.distanceKm.toFixed(1).replace('.', ',')} km` : '—'} />
        <InfoRow icon="radio-outline" label="Status" value={manual ? (nl ? 'Locatie uit · je kunt nog inchecken' : 'Location off · you can still check in') : note} />
      </View>
      {shift?.address ? <MapThumb address={shift.address} /> : null}
    </Shell>
  );
};

const SLIDES: Array<{ icon: keyof typeof Ionicons.glyphMap; title: string; body: string }> = [
  { icon: 'eye-outline', title: 'Watch your step', body: 'Look where you walk. Wear high-vis and closed shoes if the site asks.' },
  { icon: 'cafe-outline', title: 'Breaks and hours', body: 'The company sets the break. Do not work past 12 hours.' },
  { icon: 'alert-circle-outline', title: 'If something feels unsafe', body: 'Stop and tell the team lead. Then confirm below.' },
];

const SLIDES_NL: Array<{ icon: keyof typeof Ionicons.glyphMap; title: string; body: string }> = [
  { icon: 'eye-outline', title: 'Let op waar je loopt', body: 'Kijk waar je loopt. Draag een hesje en dichte schoenen als de locatie dat vraagt.' },
  { icon: 'cafe-outline', title: 'Pauzes en uren', body: 'Het bedrijf bepaalt de pauze. Werk niet langer dan 12 uur.' },
  { icon: 'alert-circle-outline', title: 'Als iets onveilig voelt', body: 'Stop en zeg het tegen de teamleider. Bevestig daarna hieronder.' },
];

export const SafetyBriefingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'SafetyBriefing'>>();
  const { state } = useApp();
  const nl = state.language === 'nl';
  const slides = nl ? SLIDES_NL : SLIDES;
  const [step, setStep] = useState(0);
  const [ok, setOk] = useState(false);
  const last = step === slides.length - 1;
  const slide = slides[step];
  return (
    <Shell
      title={nl ? `Veiligheid ${step + 1} / ${slides.length}` : `Safety ${step + 1} / ${slides.length}`}
      center
      footer={<Primary label={last ? (nl ? 'Start shift' : 'Start shift') : (nl ? 'Volgende' : 'Next')} disabled={last && !ok} onPress={() => {
        if (!last) {
          setStep((value) => value + 1);
          return;
        }
        if (!ok) return;
        navigation.navigate('ActiveShift', route.params);
      }} />}
    >
      <View style={styles.dots}>
        {slides.map((item, index) => (
          <View key={item.title} style={[styles.dot, index === step && styles.dotOn]} />
        ))}
      </View>
      <View style={styles.heroIcon}>
        <Ionicons name={slide.icon} size={48} color="#7C3AED" />
      </View>
      <Tx style={styles.heroHeading}>{slide.title}</Tx>
      <Tx style={[styles.heroSub, { textAlign: 'center', marginBottom: 8 }]}>{slide.body}</Tx>
      {last ? (
        <Pressable onPress={() => setOk((value) => !value)} style={styles.checkCard}>
          <CheckMarkBox checked={ok} />
          <Tx style={styles.checkLabel}>{nl ? 'Ik begrijp de briefing.' : 'I understand the briefing.'}</Tx>
        </Pressable>
      ) : null}
    </Shell>
  );
};

export const ActiveShiftScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ActiveShift'>>();
  const { state, checkOutShift, rateShift } = useApp();
  const shift = useShift(route.params.shiftId);
  const card = useMemo(() => (shift ? cardFromShift(shift, state.language) : null), [shift, state.language]);
  const quote = useLiveQuote(card);
  const lockedPay = useRef(quote);
  if (quote && !lockedPay.current) lockedPay.current = quote;
  const pay = lockedPay.current ?? quote;
  const [now, setNow] = useState(Date.now());
  const [rating, setRating] = useState(5);
  const [done, setDone] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [done]);
  const payStart = pay?.paidStartMin ?? parseHM(card?.teamStart || shift?.startTime || '09:00');
  const payEnd = pay?.endMin ?? parseHM(card?.end || shift?.endTime || '17:00');
  const breakMin = card?.breakMin ?? shift?.breakMinutes ?? 0;
  let startedAt = amsterdamWallMs(payStart % 1440, new Date(now));
  if (payStart >= 1440) startedAt += 86_400_000;
  const windowMs = Math.max(60_000, (payEnd - payStart) * 60_000);
  const yesterday = startedAt - 86_400_000;
  if (now < startedAt && now >= yesterday && now < yesterday + windowMs) startedAt = yesterday;
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000));
  const progress = Math.min(1, elapsed / (windowMs / 1000));
  const eh = Math.floor(elapsed / 3600);
  const em = Math.floor((elapsed % 3600) / 60);
  const es = elapsed % 60;
  const clockLabel = `${eh}h ${String(em).padStart(2, '0')}m`;
  const hourlyNet = pay && pay.hours > 0 ? pay.net / pay.hours : 0;
  const earned = Math.min(pay?.net ?? 0, Math.max(0, hourlyNet * (elapsed / 3600)));
  const application = state.applications.find((item) => item.id === route.params.applicationId);
  const checkedInMs = application?.checkedInAt ? Date.parse(application.checkedInAt) : startedAt;
  const elapsedMin = Math.max(1, Math.round((now - checkedInMs) / 60000));
  const scheduledMin = Math.round((pay?.hours ?? 0) * 60);
  const [breakStartedAt, setBreakStartedAt] = useState<number | null>(null);
  const [breakTakenMin, setBreakTakenMin] = useState(0);
  const liveBreakMin = breakStartedAt ? Math.max(0, Math.round((now - breakStartedAt) / 60000)) : 0;
  const workedMin = Math.max(1, Math.min(scheduledMin || elapsedMin, elapsedMin - breakTakenMin - liveBreakMin));
  const finish = () => {
    checkOutShift(route.params.applicationId, workedMin, breakTakenMin + liveBreakMin, rating);
    pushNotice({
      id: `pay-${route.params.applicationId}`,
      kind: 'pay',
      title: state.language === 'nl' ? 'Uren ingediend' : 'Hours submitted',
      body: state.language === 'nl' ? 'De werkgever moet je uren goedkeuren voordat Instant Payment beschikbaar is.' : 'The employer must approve your hours before Instant Payment is available.',
      at: new Date().toISOString(),
      read: false,
    }).catch(() => {});
    setDone(true);
  };
  const endsAt = formatHM(payEnd);
  return (
    <Shell
      title={done ? (state.language === 'nl' ? 'Shiftoverzicht' : 'Shift summary') : (state.language === 'nl' ? 'Op shift' : 'On shift')}
      footer={done ? (
        <Primary label={state.language === 'nl' ? 'Naar Geld' : 'Open Money'} onPress={() => navigation.navigate('MainTabs', { screen: 'Money' })} />
      ) : (
        <View>
          {breakMin > 0 ? (
            <Secondary
              label={onBreak ? (state.language === 'nl' ? 'Pauze beëindigen' : 'End break') : (state.language === 'nl' ? 'Pauze nemen' : 'Take break')}
              onPress={() => {
                if (onBreak && breakStartedAt) {
                  setBreakTakenMin((value) => value + Math.max(0, Math.round((Date.now() - breakStartedAt) / 60000)));
                  setBreakStartedAt(null);
                  setOnBreak(false);
                  return;
                }
                setBreakStartedAt(Date.now());
                setOnBreak(true);
              }}
            />
          ) : null}
          <Primary label={state.language === 'nl' ? 'Uitchecken' : 'Check out'} onPress={finish} />
        </View>
      )}
    >
      {done ? (
        <>
          <View style={styles.successWrap}>
            <View style={styles.successOrb}>
              <Ionicons name="checkmark" size={52} color="#fff" />
            </View>
            <Tx style={styles.successTitle}>{state.language === 'nl' ? 'Uitgecheckt' : 'Checked out'}</Tx>
          </View>
          <View style={styles.card}>
            <Tx style={styles.meta}>{state.language === 'nl' ? 'Gewerkte uren' : 'Hours worked'}</Tx>
            <Tx style={styles.sumHours}>{workedLabel(workedMin)}</Tx>
            <Tx style={styles.body}>
              {formatHM(payStart)}–{formatHM(payEnd)}{breakMin > 0 ? (state.language === 'nl' ? ` min ${breakMin} min pauze` : ` minus ${breakMin} min break`) : ''}
            </Tx>
            <View style={styles.sumRule} />
            <Tx style={styles.sumNet}>€{pay?.net ?? 0} {state.language === 'nl' ? 'netto' : 'net'}</Tx>
            <Tx style={styles.body}>
              {state.language === 'nl'
                ? 'Wacht op goedkeuring van de werkgever. Je saldo wordt nog niet bijgeschreven.'
                : 'Pending employer approval. Your balance is not credited yet.'}
            </Tx>
            <Tx style={styles.body}>{state.language === 'nl' ? `€${pay?.instant ?? 0} Instant Payment na goedkeuring · €${pay?.rest ?? 0} via salaris` : `€${pay?.instant ?? 0} Instant Payment after approval · €${pay?.rest ?? 0} with payroll`}</Tx>
          </View>
          <View style={styles.card}>
            <Tx style={styles.cardTitle}>{state.language === 'nl' ? 'Beoordeel de shift' : 'Rate the shift'}</Tx>
            <View style={styles.rateRow}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  onPress={() => {
                    setRating(value);
                    rateShift(route.params.applicationId, value);
                  }}
                  style={[styles.rate, rating === value && styles.rateOn]}
                >
                  <Tx style={[styles.rateText, rating === value && styles.rateTextOn]}>{value}</Tx>
                </Pressable>
              ))}
            </View>
          </View>
        </>
      ) : (
        <>
          <View style={styles.timerCard}>
            <Tx style={styles.timer}>{clockLabel}</Tx>
            <Tx style={styles.timerSec}>{String(es).padStart(2, '0')}s</Tx>
            <Tx style={styles.timerSub} numberOfLines={1}>{shift ? (state.language === 'nl' ? (shift.title.nl || shift.title.en) : shift.title.en) : ''} · {shift?.companyName}</Tx>
          </View>
          <View style={styles.card}>
            <Tx style={styles.meta}>{state.language === 'nl' ? 'Tot nu toe verdiend' : 'Earned so far'}</Tx>
            <Tx style={styles.payLine}>{formatEuro(earned)}</Tx>
            <View style={styles.track}>
              <View style={[styles.trackFill, { width: `${Math.round(progress * 1000) / 10}%` }]} />
            </View>
            <Tx style={styles.body}>
              {state.language === 'nl'
                ? `${elapsed === 0 ? `Betaling start om ${formatHM(payStart)}. ` : ''}Eindigt om ${endsAt}. Pauze ${breakMin} min, bepaald door ${shift?.companyName}.`
                : `${elapsed === 0 ? `Pay starts at ${formatHM(payStart)}. ` : ''}Ends at ${endsAt}. Break ${breakMin} min, set by ${shift?.companyName}.`}
            </Tx>
            {onBreak ? <Tx style={styles.breakNote}>{state.language === 'nl' ? `Op pauze · ${breakMin} min` : `On break · ${breakMin} min`}</Tx> : null}
          </View>
        </>
      )}
    </Shell>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  detailSheet: {
    marginTop: -12,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'visible',
    paddingTop: 10,
    paddingBottom: 8,
  },
  listingHeading: {
    marginTop: 26,
    marginBottom: 12,
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 13,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: '#6B6578',
  },
  listingCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#15131F',
    shadowOpacity: 0.04,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
  },
  listingLink: {
    borderColor: '#EFEAF6',
    shadowColor: '#15131F',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  detailBody: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 8,
  },
  routeSummary: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#F6F3FB',
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  routeSummaryText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    color: '#3A3748',
    letterSpacing: 0.1,
  },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 7 },
  taskMark: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#7C3AED', marginTop: 7 },
  taskText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 15, lineHeight: 22, color: '#241F2E' },
  mapsBtn: {
    marginTop: 12,
    minHeight: 52,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#15131F',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  mapsBtnText: { color: '#5B21B6', fontFamily: 'Poppins_600SemiBold', fontSize: 15, letterSpacing: 0.1 },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: 1,
    borderTopColor: '#F1ECFA',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderCurve: 'continuous',
    padding: 16,
    marginTop: 0,
    shadowColor: '#15131F',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  rowCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardUnread: { borderColor: '#D8C6FF' },
  cardTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F', marginBottom: 4 },
  body: { fontFamily: 'Poppins_400Regular', fontSize: 14, color: '#3A3748', lineHeight: 21 },
  meta: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799', marginBottom: 4 },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  listingDays: { flexDirection: 'row', flexWrap: 'nowrap', gap: 4 },
  dateChip: {
    flex: 1,
    minWidth: 0,
    height: 40,
    paddingHorizontal: 2,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: '#E7DFF4',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateChipOn: { backgroundColor: '#5B21B6', borderColor: '#5B21B6' },
  dateChipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: -0.3, color: '#5B21B6', textAlign: 'center' },
  dateChipTextOn: { color: '#fff' },
  slotRow: {
    marginTop: 8,
    minHeight: 48,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#EFEAF6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotTime: { fontFamily: 'Poppins_700Bold', fontSize: 16, lineHeight: 20, color: '#15131F', includeFontPadding: false },
  slotSpots: { fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 16, includeFontPadding: false },
  slotOn: { borderColor: '#5B21B6', backgroundColor: '#F8F5FF' },
  bullet: { fontFamily: 'Poppins_500Medium', fontSize: 14, lineHeight: 22, color: '#3A3748' },
  primary: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  primaryText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 16 },
  disabled: { opacity: 0.4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginBottom: 4 },
  checkLabel: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 14, lineHeight: 20, color: '#15131F' },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: '#7C3AED' },
  boxOn: { backgroundColor: '#7C3AED' },
  input: {
    backgroundColor: '#F7F5FB',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontFamily: 'Poppins_500Medium',
    fontSize: 15,
    color: '#15131F',
    letterSpacing: 0,
  },
  timerCard: {
    marginTop: 8,
    backgroundColor: '#15131F',
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  timer: { fontFamily: 'Poppins_700Bold', fontSize: 44, color: '#fff', letterSpacing: -1 },
  timerSec: { marginTop: 2, fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  timerSub: { marginTop: 4, fontFamily: 'Poppins_500Medium', fontSize: 13, color: 'rgba(255,255,255,0.78)' },
  secondary: {
    backgroundColor: '#fff',
    borderRadius: 16,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    marginBottom: 8,
  },
  secondaryText: { color: '#7C3AED', fontFamily: 'Poppins_700Bold', fontSize: 16 },
  successWrap: { alignItems: 'center', marginTop: 8 },
  successOrb: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sumHours: { fontFamily: 'Poppins_700Bold', fontSize: 32, letterSpacing: -0.6, color: '#15131F' },
  sumNet: { marginTop: 4, fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#7C3AED' },
  sumRule: { height: 1, backgroundColor: '#EFEBF8', marginVertical: 12 },
  breakNote: { marginTop: 8, fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#7C3AED' },
  rateRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  rate: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateOn: { backgroundColor: '#7C3AED' },
  rateText: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F' },
  rateTextOn: { color: '#fff' },
  salaryCard: {
    marginTop: 4,
    backgroundColor: '#15131F',
    borderRadius: 22,
    padding: 18,
  },
  salaryKicker: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  salary: { fontFamily: 'Poppins_700Bold', fontSize: 36, color: '#fff', letterSpacing: -1, marginTop: 4 },
  salarySub: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  linkRow: {
    marginTop: 12,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFEBF8',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },
  linkText: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#15131F' },
  sectionLabel: { marginTop: 18, marginBottom: 2, fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F' },
  payLine: { marginTop: 4, fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#7C3AED' },
  ibanRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  ibanText: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#15131F' },
  statRow: { flexDirection: 'row', gap: 12, marginVertical: 8 },
  stat: { flex: 1, backgroundColor: '#F4F0FE', borderRadius: 14, padding: 10 },
  statValue: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#15131F' },
  successMark: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  successTitle: { marginTop: 12, fontFamily: 'Poppins_700Bold', fontSize: 24, color: '#15131F' },
  headerAction: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#7C3AED' },
  heroIcon: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  heroHeading: { textAlign: 'center', fontFamily: 'Poppins_700Bold', fontSize: 28, letterSpacing: -0.6, color: '#15131F' },
  heroSub: { textAlign: 'center', marginTop: 8, fontFamily: 'Poppins_400Regular', fontSize: 15, lineHeight: 22, color: '#3A3748' },
  checkCard: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFEBF8',
    padding: 14,
  },
  track: { height: 8, borderRadius: 4, backgroundColor: '#F4F0FE', marginVertical: 10, overflow: 'hidden' },
  trackFill: { height: 8, borderRadius: 4, backgroundColor: '#7C3AED' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E4D8FF' },
  dotOn: { width: 22, backgroundColor: '#7C3AED' },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 14,
    shadowColor: '#15131F',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  noticeUnread: { borderColor: '#C4B5FD', backgroundColor: '#F6F1FF', borderLeftWidth: 4, borderLeftColor: '#7C3AED' },
  noticeIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#F4F0FE', alignItems: 'center', justifyContent: 'center' },
  noticePreview: { marginTop: 2, fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 18, color: '#6B6880' },
  noticeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#7C3AED' },
  noticeEmpty: { backgroundColor: '#fff', borderRadius: 20, padding: 18 },
  noticeHero: { backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center' },
  noticeTitle: { marginTop: 12, fontFamily: 'Poppins_700Bold', fontSize: 26, letterSpacing: -0.4, color: '#15131F', textAlign: 'center' },
  noticeMeta: { alignItems: 'flex-end', gap: 6 },
  noticeTime: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  noticeShift: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#EFEBF8' },
  noticeMark: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: '#F4F0FE', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  noticeMarkText: { fontFamily: 'Poppins_700Bold', color: '#7C3AED' },
  explainHero: { backgroundColor: '#15131F', borderRadius: 24, padding: 20, marginBottom: 8 },
  explainKicker: { fontFamily: 'Poppins_600SemiBold', color: '#C4B5FD', fontSize: 12, letterSpacing: 0.4 },
  explainTitle: { marginTop: 6, fontFamily: 'Poppins_700Bold', fontSize: 26, lineHeight: 32, color: '#fff' },
  explainBody: { marginTop: 8, fontFamily: 'Poppins_400Regular', fontSize: 14, lineHeight: 21, color: 'rgba(255,255,255,0.82)' },
  explainStep: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 20, padding: 14, borderWidth: 1, borderColor: '#EFEBF8' },
  explainIndex: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
  explainIndexText: { color: '#fff', fontFamily: 'Poppins_700Bold' },
  bsnCard: { backgroundColor: '#F4F0FE', borderRadius: 18, padding: 14, marginTop: 12 },
  jobBlurb: { fontFamily: 'Poppins_400Regular', fontSize: 14, lineHeight: 21, color: '#3A3748' },
});
