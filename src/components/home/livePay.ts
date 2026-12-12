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
};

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
  mode: TravelMode;
  emoji: string;
  progress: number;
};

const MODES: Array<{ mode: TravelMode; emoji: string; key: 'walkMin' | 'bikeMin' | 'carMin' }> = [
  { mode: 'walk', emoji: '🚶', key: 'walkMin' },
  { mode: 'bike', emoji: '🚲', key: 'bikeMin' },
  { mode: 'car', emoji: '🚗', key: 'carMin' },
];

export function parseHM(value: string): number {
  const [h, m] = value.split(':').map((part) => Number(part));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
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

/** Countdown label, minutes rounded down. */
export function endsInLabel(remainMin: number): string {
  const rem = Math.max(0, Math.floor(remainMin));
  return `ends in ${Math.floor(rem / 60)}h ${String(rem % 60).padStart(2, '0')}m`;
}

/**
 * Paid window starts at the earliest arrival, rounded UP to the next 15 minutes,
 * and runs until the shift end. Recompute when the clock crosses :00 or :30.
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
  if (end <= slot) end += 1440;
  const mins = Math.max(0, end - paidStart);
  const hours = mins / 60;
  const gross = Math.round(rate * hours * 100) / 100;
  const net = Math.round(gross * input.netRatio);
  const instant = Math.round(net * 0.9);
  const remainMin = Math.max(0, end - slot);

  let progress = 0;
  if (nowSeconds != null) {
    const team = parseHM(input.teamStart);
    let elapsed = nowSeconds - team * 60;
    if (elapsed < 0) elapsed += 86400;
    let total = end * 60 - team * 60;
    if (total <= 0) total += 86400;
    progress = Math.max(0, Math.min(1, elapsed / total));
  }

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
    arriveMin: arrive,
    remainMin,
    mode: best.mode,
    emoji: best.emoji,
    progress,
  };
}

export const DEMO_LIVE_CARDS: LiveCardInput[] = [
  {
    id: 'demo-postnl',
    title: 'Parcel sorter',
    company: 'PostNL',
    city: 'Tilburg',
    via: 'Tempo-Team',
    distanceKm: 83.5,
    rate: 15.5,
    netRatio: 80 / 93.87,
    teamStart: '13:30',
    end: '22:30',
    walkMin: 1000,
    bikeMin: 250,
    carMin: 64,
    breakMin: 30,
    eor: 'Tempo-Team',
    variant: 'postnl',
  },
  {
    id: 'demo-mcdonalds',
    title: 'Kitchen crew',
    company: "McDonald's",
    city: 'Rotterdam',
    distanceKm: 2.1,
    rate: 17.84,
    netRatio: 110 / 129.34,
    teamStart: '12:00',
    end: '21:45',
    walkMin: 25,
    bikeMin: 7,
    carMin: 5,
    breakMin: 30,
    eor: "McDonald's",
    variant: 'mcdonalds',
  },
];
