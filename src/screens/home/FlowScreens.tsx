import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomSheet, Screen, ScreenHeader } from '../../components/home/ScreenChrome';
import * as Location from 'expo-location';
import {
  appleMapsUrl,
  fullTimeById,
  guideForRequirement,
  loadNotices,
  pushNotice,
  saveNotices,
  shiftFromCard,
  workerReady,
  type HomeNotice,
} from '../../data/homeCatalog';
import {
  amsterdamClock,
  computeLivePay,
  demoLiveCards,
  formatDuration,
  formatEuro,
  formatHM,
  formatHoursLabel,
  type LiveCardInput,
} from '../../components/home/livePay';
import type { RootStackParamList } from '../../navigation/types';
import { useApp } from '../../state/AppContext';
import type { Shift } from '../../types';
import { pickLibraryImage } from '../../utils/pickImage';
import { last4 } from '../../utils/profileReady';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const fixed = { allowFontScaling: false as const, maxFontSizeMultiplier: 1 as const };

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text {...fixed} {...props} />;
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const navigation = useNavigation<Nav>();
  return (
    <Screen header={<ScreenHeader title={title} onBack={() => navigation.goBack()} />}>
      {children}
    </Screen>
  );
}

function cardFromShift(shift: Shift, language: 'en' | 'nl' | 'ro' | 'hu' | 'pl'): LiveCardInput {
  const demo = demoLiveCards(amsterdamClock().minutes).find((item) => item.id === shift.id);
  if (demo) return demo;
  const km = Math.max(shift.distanceKm, 0.4);
  const name = shift.companyName;
  const variant = /postnl/i.test(name) ? 'postnl' : /mcdonald/i.test(name) ? 'mcdonalds' : 'plain';
  return {
    id: shift.id,
    shiftId: shift.id,
    title: shift.title[language],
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

export const NotificationsScreen: React.FC = () => {
  const [items, setItems] = useState<HomeNotice[]>([]);
  useEffect(() => {
    loadNotices().then(setItems).catch(() => {});
  }, []);

  const update = (next: HomeNotice[]) => {
    setItems(next);
    saveNotices(next).catch(() => {});
  };

  return (
    <Shell title="Notifications">
      <Pressable
        onPress={() => update(items.map((item) => ({ ...item, read: true })))}
        style={styles.primary}
      >
        <Tx style={styles.primaryText}>Mark all read</Tx>
      </Pressable>
      {items.length === 0 ? <Tx style={styles.body}>No notifications yet.</Tx> : null}
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => update(items.map((row) => (row.id === item.id ? { ...row, read: true } : row)))}
          style={[styles.card, !item.read && styles.cardUnread]}
        >
          <Tx style={styles.cardTitle}>{item.title}</Tx>
          <Tx style={styles.body}>{item.body}</Tx>
          <Tx style={styles.meta}>{item.read ? 'Read' : 'Unread'} · {item.kind}</Tx>
        </Pressable>
      ))}
    </Shell>
  );
};

export const ContractExplainerScreen: React.FC = () => (
  <Shell title="Contracts and pay">
    <Tx style={styles.cardTitle}>Extra Shift is the platform</Tx>
    <Tx style={styles.body}>
      You are employed by an agency (uitzendbureau) or directly by the company, for example as oproepkracht. Extra Shift does not employ you. Workers use the app for free.
    </Tx>
    <Tx style={styles.cardTitle}>Contract</Tx>
    <Tx style={styles.body}>
      A framework contract is signed in the app once (ID, BSN, IBAN). Each shift then gets a short contract you sign before you join. No phone call.
    </Tx>
    <Tx style={styles.cardTitle}>Pay</Tx>
    <Tx style={styles.body}>
      Minimum rate is €14,99 per hour. The employer pre-funds the shift into escrow held by a payment provider. That money shows as Pending. After the shift you receive 90% instantly as a wage advance (voorschot op loon). The rest follows with payroll.
    </Tx>
    <Tx style={styles.cardTitle}>Taxes and insurance</Tx>
    <Tx style={styles.body}>
      Wage tax is withheld by the employer. Liability and accident cover sit with the employment contract, not with Extra Shift. The net figure on a live card is about 85% of gross and is an estimate.
    </Tx>
    <Tx style={styles.cardTitle}>Breaks and hours</Tx>
    <Tx style={styles.body}>
      Breaks are set by the company. A shift cannot run longer than 12 hours. Live pay is the rate times the hours from your earliest arrival (now plus travel, rounded up to 15 minutes) until the shift ends, and it recalculates at :00 and :30.
    </Tx>
  </Shell>
);

export const InstantPayHelpScreen: React.FC = () => {
  const { state } = useApp();
  const slips = state.applications.filter(
    (app) => app.status === 'submitted' || app.status === 'approved' || app.status === 'paid'
  );
  return (
    <Shell title="Instant pay">
      <Tx style={styles.body}>
        Escrow is funded by the employer before the shift and shown as Pending. When you check out, 90% is a wage advance to your IBAN. The remainder stays on the payslip.
      </Tx>
      <Tx style={styles.cardTitle}>IBAN</Tx>
      <Tx style={styles.body}>{state.profile.iban || 'Add an IBAN on Profile.'}</Tx>
      <Tx style={styles.cardTitle}>Payslips</Tx>
      {slips.length === 0 ? <Tx style={styles.body}>No payslips yet. They appear after a check-out.</Tx> : null}
      {slips.map((app) => {
        const shift = state.shifts.find((item) => item.id === app.shiftId);
        const gross = app.grossEarnings ?? 0;
        return (
          <View key={app.id} style={styles.card}>
            <Tx style={styles.cardTitle}>{shift?.title.en ?? 'Shift'}</Tx>
            <Tx style={styles.body}>
              {shift?.companyName} · {app.status} · gross {formatEuro(gross)} · instant {formatEuro(gross * 0.9)}
            </Tx>
          </View>
        );
      })}
    </Shell>
  );
};

export const FaqScreen: React.FC = () => (
  <Shell title="Help">
    {[
      ['Who employs me?', 'The agency or the company on the shift. Extra Shift is only the platform.'],
      ['When am I paid?', '90% after check-out as a wage advance. The rest with payroll. Pending means the employer escrow is not released yet.'],
      ['What if I need a certificate?', 'Open the requirement on the shift. The course, duration and cost are listed. You can still see every shift.'],
      ['How do I check in?', 'Join, sign the contract, then check in at the address. A three-step safety briefing follows.'],
      ['Can I change language?', 'Profile → language. English, Dutch and Romanian are supported, plus the other app languages.'],
    ].map(([q, a]) => (
      <View key={q} style={styles.card}>
        <Tx style={styles.cardTitle}>{q}</Tx>
        <Tx style={styles.body}>{a}</Tx>
      </View>
    ))}
  </Shell>
);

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
      <Tx style={styles.cardTitle}>{guide.course}</Tx>
      <Tx style={styles.body}>Duration: {guide.duration}</Tx>
      <Tx style={styles.body}>Cost: {guide.cost}</Tx>
      <Tx style={styles.body}>{guide.body}</Tx>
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
    <Shell title={job.title}>
      <Tx style={styles.cardTitle}>{job.company}</Tx>
      <Tx style={styles.body}>Via {job.agency} · {job.city}</Tx>
      <Tx style={styles.body}>{formatEuro(job.salaryMonth, 0)} / month · {job.hoursWeek} h/week</Tx>
      <Tx style={styles.body}>{job.contractType}</Tx>
      <Tx style={styles.body}>{job.summary}</Tx>
      <Pressable onPress={() => Linking.openURL(appleMapsUrl(job.address, 'car')).catch(() => {})} style={styles.secondary}>
        <Tx style={styles.secondaryText}>Open in Apple Maps</Tx>
      </Pressable>
      <Pressable onPress={() => navigation.navigate('ContractExplainer')} style={styles.secondary}>
        <Tx style={styles.secondaryText}>How this contract works</Tx>
      </Pressable>
      <Pressable onPress={() => navigation.navigate('Messages')} style={styles.primary}>
        <Tx style={styles.primaryText}>Message the agency</Tx>
      </Pressable>
    </Shell>
  );
};

function useShift(shiftId: string | undefined) {
  const { state } = useApp();
  return useMemo(() => {
    const stored = state.shifts.find((item) => item.id === shiftId);
    if (stored || !shiftId) return stored;
    const card = demoLiveCards(amsterdamClock().minutes).find((item) => item.id === shiftId);
    return card ? shiftFromCard(card) : undefined;
  }, [state.shifts, shiftId]);
}

export const HomeShiftScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'HomeShift'>>();
  const { state } = useApp();
  const shift = useShift(route.params.shiftId);
  const card = useMemo(
    () => (shift ? cardFromShift(shift, state.language) : null),
    [shift, state.language]
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (!shift || !card) {
    return (
      <Shell title="Shift">
        <Tx style={styles.body}>This shift is no longer available.</Tx>
      </Shell>
    );
  }
  const clock = new Date();
  const minutes = clock.getHours() * 60 + clock.getMinutes();
  const live = computeLivePay(card, minutes);
  const continueJoin = () => {
    setConfirmOpen(false);
    if (!workerReady(state.profile)) {
      navigation.navigate('JoinOnboarding', { shiftId: shift.id });
      return;
    }
    navigation.navigate('ContractPreview', { shiftId: shift.id });
  };
  return (
    <Shell title={card.title}>
      <Tx style={styles.kicker}>{card.company} · via {card.eor}</Tx>
      <Tx style={styles.cardTitle}>{formatEuro(live.net, 0)} net · {formatEuro(live.gross)} gross</Tx>
      <Tx style={styles.body}>
        {card.teamStart} – {card.end} · break {card.breakMin} min, set by {card.company}. Max 12 h.
      </Tx>
      <Tx style={styles.body}>
        Arrive at {formatHM(live.paidStartMin)} (rounded up to the quarter hour). Paid window {formatHM(live.paidStartMin)} – {formatHM(live.endMin)} ({formatHoursLabel(live.hours)}). Instant 90% {formatEuro(live.instant)} · rest {formatEuro(live.rest)}.
      </Tx>
      <Pressable onPress={() => Linking.openURL(appleMapsUrl(shift.address, 'car')).catch(() => {})} style={styles.secondary}>
        <Tx style={styles.secondaryText}>{shift.address}</Tx>
      </Pressable>
      <Tx style={styles.cardTitle}>Travel</Tx>
      {([
        ['walk', '🚶', card.walkMin],
        ['bike', '🚲', card.bikeMin],
        ['car', '🚗', card.carMin],
      ] as const).filter(([mode, , mins]) => mode !== 'walk' || mins <= 120).map(([mode, emoji, mins]) => (
        <Pressable
          key={mode}
          onPress={() => Linking.openURL(appleMapsUrl(shift.address, mode)).catch(() => {})}
          style={styles.secondary}
        >
          <Tx style={styles.secondaryText}>{emoji} {formatDuration(mins)} · directions</Tx>
        </Pressable>
      ))}
      <Tx style={styles.cardTitle}>Requirements</Tx>
      {(card.requirements ?? []).map((item) => {
        const guide = guideForRequirement(item);
        return (
          <Pressable
            key={item}
            onPress={() => guide && navigation.navigate('CertificateGuide', { cert: guide.cert })}
            style={styles.secondary}
          >
            <Tx style={styles.secondaryText}>{item}{guide ? ' · how to get it' : ''}</Tx>
          </Pressable>
        );
      })}
      <Tx style={styles.meta}>Estimate uses net ≈ 85% of gross. Minimum rate €14,99/h.</Tx>
      <Pressable onPress={() => setConfirmOpen(true)} hitSlop={8} style={styles.primary}>
        <Tx style={styles.primaryText}>Jump in ⚡</Tx>
      </Pressable>
      <BottomSheet visible={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <Tx style={styles.cardTitle}>{card.title}</Tx>
        <Tx style={styles.body}>{card.company} · {card.city}</Tx>
        <Tx style={styles.body}>
          Arrive at {formatHM(live.paidStartMin)} · {formatEuro(live.net, 0)} net · {formatEuro(live.instant, 0)} instant
        </Tx>
        <Pressable onPress={continueJoin} style={styles.primary}>
          <Tx style={styles.primaryText}>Confirm & sign contract</Tx>
        </Pressable>
      </BottomSheet>
    </Shell>
  );
};

export const ContractPreviewScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ContractPreview'>>();
  const { state, joinShiftNow } = useApp();
  const shift = useShift(route.params.shiftId);
  const [agreed, setAgreed] = useState(false);
  if (!shift) {
    return (
      <Shell title="Contract">
        <Tx style={styles.body}>Shift not found.</Tx>
      </Shell>
    );
  }
  const sign = () => {
    if (!agreed) return;
    if (!workerReady(state.profile)) {
      navigation.navigate('JoinOnboarding', { shiftId: shift.id });
      return;
    }
    const applicationId = joinShiftNow(shift);
    if (!applicationId) return;
    pushNotice({
      id: `n-${applicationId}`,
      kind: 'contract',
      title: 'Contract signed',
      body: `${shift.title.en} at ${shift.companyName}. You are employed by the agency or company on the contract.`,
      at: new Date().toISOString(),
      read: false,
    }).catch(() => {});
    navigation.navigate('YoureIn', { shiftId: shift.id, applicationId });
  };
  return (
    <Shell title="Shift contract">
      <Tx style={styles.body}>
        This is a short assignment contract for {shift.title.en} at {shift.companyName}, {shift.address}. The employer is the agency or the company named on the shift, not Extra Shift. Pay is at least €14,99/h, pre-funded into escrow. Breaks are {shift.breakMinutes} minutes. The shift ends at {shift.endTime} and cannot exceed 12 hours. 90% is a wage advance after check-out; the rest follows payroll. Tax and employee insurance are handled by the employer.
      </Tx>
      <Pressable onPress={() => setAgreed((value) => !value)} style={styles.checkRow}>
        <View style={[styles.box, agreed && styles.boxOn]} />
        <Tx style={styles.body}>I have read this contract and I sign it.</Tx>
      </Pressable>
      <Pressable onPress={sign} style={[styles.primary, !agreed && styles.disabled]}>
        <Tx style={styles.primaryText}>Sign and continue</Tx>
      </Pressable>
    </Shell>
  );
};

export const JoinOnboardingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'JoinOnboarding'>>();
  const { state, updateProfile } = useApp();
  const shift = useShift(route.params.shiftId);
  const [name, setName] = useState(state.profile.fullName);
  const [phone, setPhone] = useState(state.profile.phone);
  const [iban, setIban] = useState(state.profile.iban);
  const [bsn, setBsn] = useState('');
  const [photo, setPhoto] = useState(state.profile.idPhotoUri);
  const [signed, setSigned] = useState(Boolean(state.profile.frameworkSigned));

  const save = () => {
    if (name.trim().length < 2 || phone.trim().length < 8 || iban.replace(/\s/g, '').length < 8) return;
    if (bsn.replace(/\D/g, '').length < 8 && !state.profile.bsnLast4) return;
    if (!photo || !signed) return;
    updateProfile({
      fullName: name.trim(),
      phone: phone.trim(),
      iban: iban.trim(),
      idVerified: true,
      idPhotoUri: photo,
      bsnLast4: bsn.replace(/\D/g, '').length >= 4 ? last4(bsn) : state.profile.bsnLast4,
      frameworkSigned: true,
    });
    if (!shift) {
      navigation.goBack();
      return;
    }
    navigation.navigate('ContractPreview', { shiftId: shift.id });
  };

  return (
    <Shell title="Before you join">
      <Tx style={styles.body}>Personal details, ID, BSN and IBAN are stored on this phone. Only the last 4 digits of the BSN are kept.</Tx>
      <Tx style={styles.meta}>Full name</Tx>
      <TextInput value={name} onChangeText={setName} style={styles.input} autoComplete="name" />
      <Tx style={styles.meta}>Phone</Tx>
      <TextInput value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" />
      <Tx style={styles.meta}>IBAN</Tx>
      <TextInput value={iban} onChangeText={setIban} style={styles.input} autoCapitalize="characters" />
      <Tx style={styles.meta}>BSN</Tx>
      <TextInput value={bsn} onChangeText={setBsn} style={styles.input} keyboardType="number-pad" placeholder={state.profile.bsnLast4 ? `On file ••••${state.profile.bsnLast4}` : '9 digits'} />
      <Pressable
        onPress={async () => {
          const uri = await pickLibraryImage([3, 2], 0.7, 'Photo access', 'Allow a photo of your ID so the contract can be signed.');
          if (uri) setPhoto(uri);
        }}
        style={styles.secondary}
      >
        <Tx style={styles.secondaryText}>{photo ? 'ID photo added' : 'Upload ID photo'}</Tx>
      </Pressable>
      <Pressable onPress={() => setSigned((value) => !value)} style={styles.checkRow}>
        <View style={[styles.box, signed && styles.boxOn]} />
        <Tx style={styles.body}>I sign the framework employment contract.</Tx>
      </Pressable>
      <Pressable onPress={save} style={styles.primary}>
        <Tx style={styles.primaryText}>{shift ? 'Save and join' : 'Save documents'}</Tx>
      </Pressable>
    </Shell>
  );
};

export const YoureInScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'YoureIn'>>();
  const shift = useShift(route.params.shiftId);
  return (
    <Shell title="You're in">
      <Tx style={styles.cardTitle}>{shift?.title.en ?? 'Shift confirmed'}</Tx>
      <Tx style={styles.body}>
        No call needed. Go to {shift?.address ?? 'the shift address'}. Check in when you arrive, then a short safety briefing, then the timer starts.
      </Tx>
      <Pressable
        onPress={() => navigation.navigate('CheckIn', route.params)}
        style={styles.primary}
      >
        <Tx style={styles.primaryText}>Check in</Tx>
      </Pressable>
    </Shell>
  );
};

export const CheckInScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'CheckIn'>>();
  const { checkInShift } = useApp();
  const shift = useShift(route.params.shiftId);
  const [note, setNote] = useState('We use your location only to confirm you are at the shift.');
  const [manual, setManual] = useState(false);

  const go = () => {
    checkInShift(route.params.applicationId);
    navigation.navigate('SafetyBriefing', route.params);
  };

  const locate = async () => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setNote('Location is off. If you are at the address you can still check in.');
        setManual(true);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setNote(`Location received (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}).`);
      go();
    } catch {
      setNote('Location is unavailable here. Check in if you are on site.');
      setManual(true);
    }
  };

  return (
    <Shell title="Check in">
      <Tx style={styles.body}>{shift?.address}</Tx>
      <Tx style={styles.body}>{note}</Tx>
      <Pressable onPress={locate} style={styles.primary}>
        <Tx style={styles.primaryText}>Use my location</Tx>
      </Pressable>
      {manual ? (
        <Pressable onPress={go} style={styles.secondary}>
          <Tx style={styles.secondaryText}>I am at the location</Tx>
        </Pressable>
      ) : null}
    </Shell>
  );
};

const SLIDES = [
  'Look where you walk. High-vis and closed shoes if the site asks.',
  'The company sets the break. Do not work past 12 hours.',
  'Stop if something is unsafe and tell the team lead. Then confirm below.',
];

export const SafetyBriefingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'SafetyBriefing'>>();
  const [step, setStep] = useState(0);
  const [ok, setOk] = useState(false);
  const last = step === SLIDES.length - 1;
  return (
    <Shell title={`Safety ${step + 1} / ${SLIDES.length}`}>
      <Tx style={styles.cardTitle}>{SLIDES[step]}</Tx>
      {last ? (
        <Pressable onPress={() => setOk((value) => !value)} style={styles.checkRow}>
          <View style={[styles.box, ok && styles.boxOn]} />
          <Tx style={styles.body}>I understand the briefing.</Tx>
        </Pressable>
      ) : null}
      <Pressable
        onPress={() => {
          if (!last) {
            setStep((value) => value + 1);
            return;
          }
          if (!ok) return;
          navigation.navigate('ActiveShift', route.params);
        }}
        style={[styles.primary, last && !ok && styles.disabled]}
      >
        <Tx style={styles.primaryText}>{last ? 'Start shift' : 'Next'}</Tx>
      </Pressable>
    </Shell>
  );
};

export const ActiveShiftScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ActiveShift'>>();
  const { state, checkOutShift, demoApproveHours } = useApp();
  const app = state.applications.find((item) => item.id === route.params.applicationId);
  const shift = useShift(route.params.shiftId);
  const [now, setNow] = useState(Date.now());
  const [rating, setRating] = useState(5);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const start = app?.checkedInAt ? new Date(app.checkedInAt).getTime() : now;
  const elapsed = Math.max(0, Math.floor((now - start) / 1000));
  const hh = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  const finish = () => {
    const worked = Math.max(15, Math.round(elapsed / 60));
    checkOutShift(route.params.applicationId, worked, shift?.breakMinutes ?? 0, rating);
    demoApproveHours(route.params.applicationId);
    pushNotice({
      id: `pay-${route.params.applicationId}`,
      kind: 'pay',
      title: 'Payment received',
      body: '90% is on the way to your IBAN. The rest is pending with payroll.',
      at: new Date().toISOString(),
      read: false,
    }).catch(() => {});
    setDone(true);
  };
  return (
    <Shell title="On shift">
      <Tx style={styles.timer}>{hh}:{mm}:{ss}</Tx>
      <Tx style={styles.body}>{shift?.title.en} · {shift?.companyName}</Tx>
      {done ? (
        <>
          <Tx style={styles.body}>Checked out. The advance is in Money. Escrow for the rest stays pending until payroll.</Tx>
          <Pressable onPress={() => navigation.navigate('MainTabs', { screen: 'Money' })} style={styles.primary}>
            <Tx style={styles.primaryText}>Open Money</Tx>
          </Pressable>
        </>
      ) : (
        <>
          <Tx style={styles.meta}>Rate the shift</Tx>
          <View style={styles.rateRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable key={value} onPress={() => setRating(value)} style={[styles.rate, rating === value && styles.rateOn]}>
                <Tx style={styles.secondaryText}>{value}</Tx>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={finish} style={styles.primary}>
            <Tx style={styles.primaryText}>Check out</Tx>
          </Pressable>
        </>
      )}
    </Shell>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F3FF' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 28, lineHeight: 30, color: '#15131F', fontFamily: 'Poppins_500Medium' },
  barTitle: { flex: 1, fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#15131F' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: { borderWidth: 1, borderColor: '#7A2CF5' },
  cardTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F', marginBottom: 6 },
  body: { fontFamily: 'Poppins_400Regular', fontSize: 14, color: '#3A3748', lineHeight: 20, marginBottom: 8 },
  meta: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799', marginBottom: 6 },
  kicker: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#7A2CF5', marginBottom: 6 },
  primary: {
    backgroundColor: '#7A2CF5',
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 15 },
  secondary: {
    backgroundColor: '#fff',
    borderRadius: 14,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  secondaryText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#15131F' },
  disabled: { opacity: 0.45 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#7A2CF5' },
  boxOn: { backgroundColor: '#7A2CF5' },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontFamily: 'Poppins_500Medium',
    fontSize: 15,
  },
  timer: { fontFamily: 'Poppins_700Bold', fontSize: 42, color: '#15131F', marginBottom: 8 },
  rateRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  rate: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateOn: { backgroundColor: '#E9D8FF' },
});
