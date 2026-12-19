import { shotClock } from '../../shot/iosShot';

/** Pay math from the approved Home mock (t516). */

export const MIN_HOURLY_EUR = 14.99;

export type TravelMode = 'walk' | 'bike' | 'car';

export type LiveCardInput = {
  id: string;
  title: string;
  company: string;
  city: string;
  via?: string;
  distanceKm: number;
  rate: number;
  /** net / reference gross, from the mock datasets. */
  netRatio: number;
  teamStart: string;
  end: string;
  walkMin: number;
  bikeMin: number;
  carMin: number;
  breakMin: number;
  eor: string;
  variant: 'postnl' | 'mcdonalds' | 'plain';
  shiftId?: string;
  address?: string;
  requirements?: string[];
  dateLabel?: string;
  spotsLeft?: number;
};

/** Red at 10 or fewer, orange above 10, green above 20. */
export function spotsAppearance(spots: number): { background: string; color: string } {
  if (spots > 20) return { background: '#DCFCE7', color: '#166534' };
  if (spots > 10) return { background: '#FFEDD5', color: '#C2410C' };
  return { background: '#FEE2E2', color: '#B91C1C' };
}

export type LivePay = {
  rate: number;
  gross: number;
  net: number;
  instant: number;
  rest: number;
  holiday: number;
  tax: number;
  hours: number;
  paidStartMin: number;
  endMin: number;
  arriveMin: number;
  remainMin: number;
  /** Whole seconds left until the shift end. */
  remainSec: number;
  mode: TravelMode;
  emoji: string;
  progress: number;
};

const MODES: Array<{ mode: TravelMode; emoji: string; key: 'walkMin' | 'bikeMin' | 'carMin' }> = [
  { mode: 'walk', emoji: '🚶', key: 'walkMin' },
  { mode: 'bike', emoji: '🚲', key: 'bikeMin' },
  { mode: 'car', emoji: '🚗', key: 'carMin' },
];

/** Clock in Europe/Amsterdam, not the device/UTC clock. A simulator shot can pin it. */
export function amsterdamClock(date?: Date): { minutes: number; seconds: number } {
  const when = date ?? shotClock() ?? new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Amsterdam',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(when);
  const num = (type: string) => {
    const raw = parts.find((part) => part.type === type)?.value ?? '0';
    const value = Number(raw);
    return Number.isFinite(value) ? value : 0;
  };
  const hour = num('hour') % 24;
  const minute = num('minute');
  const second = num('second');
  return {
    minutes: hour * 60 + minute + second / 60,
    seconds: hour * 3600 + minute * 60 + second,
  };
}

export function parseHM(value: string): number {
  const [h, m] = value.split(':').map((part) => Number(part));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/** Snap a clock time down onto the previous :00 or :30. */
export function floorToHalfHour(totalMinutes: number): number {
  const mins = Math.floor(totalMinutes);
  const wrapped = ((mins % 1440) + 1440) % 1440;
  return Math.floor(wrapped / 30) * 30;
}

/** Scale a chip row so it stays inside the space left of Contract. */
export function chipRowScale(available: number, natural: number): number {
  if (!(available > 0) || !(natural > 0) || natural <= available) return 1;
  return Math.max(0.72, available / natural);
}

export function formatHM(total: number): string {
  const mins = ((Math.floor(total) % 1440) + 1440) % 1440;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatEuro(amount: number, digits = 2): string {
  return `€${amount.toFixed(digits).replace('.', ',')}`;
}

export function formatDuration(mins: number): string {
  const whole = Math.max(0, Math.round(mins));
  if (whole >= 60) {
    const h = Math.floor(whole / 60);
    const m = whole % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }
  return `${whole} min`;
}

export function formatHoursLabel(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** 7.25 h → 7h 15m. Same wording on the confirm sheet and the shift summary. */
export function formatPaidHours(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/** Countdown that ticks every second. Under an hour the hours drop off. */
export function endsInLabel(remainSec: number, language = 'en'): string {
  const rem = Math.max(0, Math.floor(remainSec));
  const h = Math.floor(rem / 3600);
  const m = Math.floor((rem % 3600) / 60);
  const s = rem % 60;
  const ss = String(s).padStart(2, '0');
  const head = language === 'nl' ? 'eindigt over' : language === 'ro' ? 'se termină în' : language === 'hu' ? 'vége' : language === 'pl' ? 'koniec za' : 'ends in';
  if (h > 0) return `${head} ${h}h ${String(m).padStart(2, '0')}m ${ss}s`;
  return `${head} ${m}m ${ss}s`;
}

/** Full shift pay from the posted start to the end. The live bar still uses elapsed time. */
export function fullShiftMoney(input: LiveCardInput): { rate: number; hours: number; gross: number; net: number; instant: number } {
  let start = parseHM(input.teamStart);
  let end = parseHM(input.end);
  if (end <= start) end += 1440;
  const hours = paidHoursBetween(start, end, input.breakMin);
  const rate = Math.max(MIN_HOURLY_EUR, input.rate);
  const gross = Math.round(rate * hours * 100) / 100;
  const ratio = input.netRatio > 0 ? input.netRatio : 0.85;
  const net = Math.round(gross * ratio);
  const instant = Math.round(net * 0.9);
  return { rate, hours, gross, net, instant };
}

/** Clock span minus the company break, never over 12 h. Break is unpaid. */
export function paidHoursBetween(startMin: number, endMin: number, breakMin: number): number {
  const span = Math.max(0, endMin - startMin);
  const unpaid = Math.min(span, Math.max(0, breakMin || 0));
  return Math.min(12, Math.max(0, span - unpaid) / 60);
}

/** Arrive before the shift starts, by the travel time, on a quarter hour. Never at or after the start. */
export function plannedArrival(startMin: number, travelMin: number): number {
  const travel = Math.max(1, Math.round(travelMin));
  let snapped = Math.floor((startMin - travel) / 15) * 15;
  if (snapped >= startMin) snapped = startMin - 15;
  return snapped;
}

/**
 * Paid window starts at the earliest arrival, rounded UP to the next 15 minutes,
 * and runs until the shift end. The company break is unpaid.
 */
export function computeLivePay(input: LiveCardInput, nowMinutes: number, nowSeconds?: number): LivePay {
  const rate = Math.max(MIN_HOURLY_EUR, input.rate);
  const slot = Math.floor(nowMinutes);
  const best = MODES.reduce((winner, mode) =>
    input[mode.key] < input[winner.key] ? mode : winner
  );
  const travel = input[best.key];
  const arrive = slot + travel;
  const paidStart = Math.ceil(arrive / 15) * 15;
  let end = parseHM(input.end);
  const startClock = parseHM(input.teamStart);
  if (end <= startClock) end += 1440;
  const ended = slot >= end;
  const hours = ended ? 0 : paidHoursBetween(Math.max(paidStart, startClock), end, input.breakMin);
  const gross = Math.round(rate * hours * 100) / 100;
  const net = Math.round(gross * input.netRatio);
  const instant = Math.round(net * 0.9);
  const remainMin = Math.max(0, end - slot);
  const second = nowSeconds != null ? ((nowSeconds % 60) + 60) % 60 : 0;
  let cursor = slot * 60 + second;
  if (end > 1440 && cursor < (end - 1440) * 60) cursor += 86400;
  const remainSec = Math.max(0, end * 60 - cursor);
  let startMin = parseHM(input.teamStart);
  if (startMin > end) startMin -= 1440;
  const totalSec = Math.max(60, (end - startMin) * 60);
  const elapsedSec = Math.max(0, totalSec - remainSec);
  const progress = Math.max(0, Math.min(1, elapsedSec / totalSec));

  return {
    rate,
    gross,
    net,
    instant,
    rest: net - instant,
    holiday: Math.round(gross * 0.08 * 100) / 100,
    tax: Math.round((gross - net) * 100) / 100,
    hours,
    paidStartMin: paidStart,
    endMin: end,
    arriveMin: slot >= parseHM(input.teamStart) ? slot : plannedArrival(parseHM(input.teamStart), travel),
    remainMin,
    remainSec,
    mode: best.mode,
    emoji: best.emoji,
    progress,
  };
}

/** A shift that has not started: you arrive at the posted start, rounded up to the quarter hour. */
export function scheduledArrival(input: LiveCardInput): { start: number; end: number } {
  const start = Math.ceil(parseHM(input.teamStart) / 15) * 15;
  let end = parseHM(input.end);
  if (end <= start) end += 1440;
  return { start, end };
}

/** Paid hours for a shift that has not started. The break is unpaid, and a shift never exceeds 12 h. */
export function scheduledHours(input: LiveCardInput): number {
  const window = scheduledArrival(input);
  return paidHoursBetween(window.start, window.end, input.breakMin);
}

/** Live demo cards and shifts whose window contains "now" use live pay. Upcoming shifts use the scheduled window. */
export function isShiftLive(input: LiveCardInput, nowMinutes: number): boolean {
  if (input.id.startsWith('demo-')) return true;
  const now = Math.floor(nowMinutes) % 1440;
  const start = parseHM(input.teamStart);
  let end = parseHM(input.end);
  if (end <= start) end += 1440;
  return now >= start && now < end;
}

/** One quote for cards, detail, confirm, pay sheet and Money. */
export function quoteFor(input: LiveCardInput, nowMinutes: number, nowSeconds?: number): LivePay {
  if (isShiftLive(input, nowMinutes)) return computeLivePay(input, nowMinutes, nowSeconds);
  return computeScheduledPay(input, nowMinutes, nowSeconds);
}

export function computeScheduledPay(input: LiveCardInput, nowMinutes: number, nowSeconds?: number): LivePay {
  const live = computeLivePay(input, nowMinutes, nowSeconds);
  const hours = scheduledHours(input);
  const rate = Math.max(MIN_HOURLY_EUR, input.rate);
  const gross = Math.round(rate * hours * 100) / 100;
  const net = Math.round(gross * (input.netRatio > 0 ? input.netRatio : 0.85));
  const instant = Math.round(net * 0.9);
  const window = scheduledArrival(input);
  const start = window.start;
  const end = window.end;
  return {
    ...live,
    rate,
    gross,
    net,
    instant,
    rest: net - instant,
    holiday: Math.round(gross * 0.08 * 100) / 100,
    tax: Math.round((gross - net) * 100) / 100,
    hours,
    paidStartMin: start,
    endMin: end,
    arriveMin: plannedArrival(start, Math.min(input.walkMin, input.bikeMin, input.carMin)),
    progress: 0,
  };
}

/** ASAP badge. Upcoming shifts never use the LIVE countdown. */
export function startsInLabel(input: LiveCardInput, nowMinutes: number): string {
  if (!input.id.startsWith('demo-') && isShiftLive(input, nowMinutes)) return 'Happening now';
  const now = Math.floor(nowMinutes) % 1440;
  const start = parseHM(input.teamStart);
  let wait = start - now;
  if (input.dateLabel === 'Tomorrow' || wait <= 0) {
    if (wait <= 0) wait += 1440;
    if (wait >= 12 * 60) return `Starts tomorrow ${formatHM(start)}`;
  }
  const h = Math.floor(wait / 60);
  const m = wait % 60;
  if (h <= 0) return `Starts in ${m}m`;
  return `Starts in ${h}h ${String(m).padStart(2, '0')}m`;
}

/** Role only. The company already sits in the location pill. */
export function shortRole(title: string, company: string, language: string = 'en'): string {
  const hay = `${title} ${company}`.toLowerCase();
  const nl = language === 'nl';
  if (/ept|pallet|reach/.test(hay)) return nl ? 'EPT-chauffeur' : 'EPT driver';
  if (/grocery|picker|boodschap|order/.test(hay)) return nl ? 'Boodschappenpicker' : 'Grocery picker';
  if (/courier|bike|delivery|bezorg/.test(hay)) return nl ? 'Fietskoerier' : 'Bike courier';
  if (/parcel|sorter|pakket/.test(hay)) return nl ? 'Pakketsorteerder' : 'Parcel sorter';
  if (/kitchen|crew|barista|keuken/.test(hay) && /mcdonald|kitchen|keuken/.test(hay)) return nl ? 'Keukenmedewerker' : 'Kitchen crew';
  if (/barista|coffee/.test(hay)) return 'Barista';
  if (/clean|facility|schoon/.test(hay)) return nl ? 'Schoonmaker' : 'Cleaner';
  if (/bakery|baker|bakker/.test(hay)) return nl ? 'Bakker' : 'Baker';
  if (/hotel|housekeep|guest/.test(hay)) return 'Housekeeping';
  if (/warehouse|operator|magazijn/.test(hay)) return nl ? 'Magazijnmedewerker' : 'Warehouse operator';
  const stripped = title
    .replace(new RegExp(company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = (stripped || title).split(' ').filter(Boolean).slice(0, 3);
  return words.join(' ') || title;
}

/** Dutch grouping: 2650 → €2.650 */
export function formatEuroGroup(amount: number): string {
  const whole = Math.round(amount);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `€${grouped}`;
}

const DEMO_BASE: LiveCardInput[] = [
  {
    id: 'demo-postnl',
    title: 'PostNL Warehouse Parcel Sorter (8h Shift)',
    company: 'PostNL',
    city: 'Tilburg',
    via: 'Tempo-Team',
    distanceKm: 8.4,
    rate: 18.5,
    netRatio: 80 / 93.87,
    teamStart: '13:30',
    end: '22:30',
    address: 'PostNL Sorteercentrum, Ledeboerstraat 82, Tilburg',
    requirements: ['18+ Years', 'S3 Safety Shoes'],
    walkMin: 105,
    bikeMin: 28,
    carMin: 15,
    breakMin: 30,
    eor: 'Tempo-Team',
    variant: 'postnl',
    spotsLeft: 2,
  },
  {
    id: 'demo-mcdonalds',
    title: 'Kitchen crew',
    company: "McDonald's",
    city: 'Tilburg',
    address: "McDonald's Tilburg Centrum, Heuvelring 118, Tilburg",
    requirements: ['18+ Years', 'Food Hygiene / HACCP'],
    distanceKm: 3.2,
    rate: 16.75,
    netRatio: 110 / 129.34,
    teamStart: '12:00',
    end: '21:45',
    walkMin: 40,
    bikeMin: 11,
    carMin: 6,
    breakMin: 30,
    eor: "McDonald's",
    variant: 'mcdonalds',
    spotsLeft: 14,
  },
  {
    id: 'demo-idlogistics',
    title: 'EPT driver',
    company: 'ID Logistics',
    city: 'Tilburg',
    address: 'ID Logistics, Asteriastraat 20, Tilburg',
    requirements: ['18+ Years', 'EPT / Forklift Cert'],
    distanceKm: 6.1,
    rate: 17.25,
    netRatio: 0.85,
    teamStart: '07:00',
    end: '15:30',
    walkMin: 74,
    bikeMin: 20,
    carMin: 12,
    breakMin: 30,
    eor: 'ID Logistics',
    variant: 'plain',
    spotsLeft: 3,
  },
];

/**
 * Windows are fixed at the first clock reading. PostNL is 1h into a 9h
 * shift (short bar). McDonald's is 6h into a 7.5h shift (mostly full bar).
 * The bar is elapsed/total, so both grow as the countdown drops.
 */
const DEMO_WINDOWS = [
  { remainMin: 8 * 60, durationMin: 9 * 60 },
  { remainMin: 90, durationMin: 7.5 * 60 },
  { remainMin: 5 * 60, durationMin: 8.5 * 60 },
];
let frozenDemo: LiveCardInput[] | null = null;

export function demoLiveCards(nowMinutes: number, language: string = 'en'): LiveCardInput[] {
  if (!frozenDemo) {
    frozenDemo = DEMO_BASE.map((card, index) => {
      const spec = DEMO_WINDOWS[index] ?? DEMO_WINDOWS[0];
      const rawStart = nowMinutes - (spec.durationMin - spec.remainMin);
      const start = Math.round(rawStart / 15) * 15;
      const end = start + spec.durationMin;
      return {
        ...card,
        teamStart: formatHM(start),
        end: formatHM(end),
      };
    });
  }
  if (language !== 'nl') return frozenDemo;
  return frozenDemo.map((card) => ({
    ...card,
    title: card.title === 'PostNL Warehouse Parcel Sorter (8h Shift)' ? 'PostNL magazijn pakketsorteerder (8u shift)' : card.title === 'Kitchen crew' ? 'Keukenmedewerker' : card.title,
    requirements: (card.requirements ?? []).map((item) => {
      if (/18\+/.test(item)) return '18+ jaar';
      if (/safety shoe/i.test(item)) return 'S3 veiligheidsschoenen';
      if (/haccp|hygiene/i.test(item)) return 'Voedselhygiëne / HACCP';
      return item;
    }),
  }));
}
