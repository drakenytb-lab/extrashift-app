import AsyncStorage from '@react-native-async-storage/async-storage';
import { toLocalISODate } from './seedShifts';
import type { LiveCardInput } from '../components/home/livePay';
import type { LocalizedList, LocalizedText, Shift, WorkerProfile } from '../types';
import { workerCanApply } from '../utils/profileReady';

const NOTICE_KEY = 'extrashift_notices_v1';

export type HomeNotice = {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  kind: 'live' | 'pay' | 'contract';
};

export type FullTimeJob = {
  id: string;
  title: string;
  company: string;
  agency: string;
  city: string;
  address: string;
  salaryMonth: number;
  contractType: string;
  hoursWeek: number;
  summary: string;
  variant: 'postnl' | 'mcdonalds' | 'plain';
  distanceKm: number;
};

export type CertGuide = {
  cert: string;
  course: string;
  duration: string;
  cost: string;
  body: string;
};

const CERTS: CertGuide[] = [
  {
    cert: 'EPT',
    course: 'Reach truck (EPT) certificate',
    duration: '1–2 days',
    cost: '€250–€400',
    body: 'A short practical course at a certified trainer. You need it before an EPT shift. Extra Shift only links the course — the agency still employs you.',
  },
  {
    cert: 'Forklift',
    course: 'Forklift / heftruck certificate',
    duration: '2–3 days',
    cost: '€350–€550',
    body: 'Includes theory and a driving test. Bring an ID. The certificate is yours and works across employers.',
  },
  {
    cert: 'VCA',
    course: 'VCA basis safety',
    duration: '1 day',
    cost: '€150–€200',
    body: 'Basic workplace safety for warehouses and construction. Most logistics sites ask for VCA or an equivalent briefing.',
  },
  {
    cert: 'HACCP',
    course: 'Food hygiene (HACCP)',
    duration: 'Half day',
    cost: '€40–€90',
    body: 'Online or in class. Kitchen and food-production shifts ask for this before the first service.',
  },
  {
    cert: 'BHV',
    course: 'First aid / BHV',
    duration: '1–2 days',
    cost: '€150–€250',
    body: 'Emergency response for the workplace. Useful, not required for every shift.',
  },
];

export function guideForRequirement(label: string): CertGuide | null {
  const hay = label.toLowerCase();
  return CERTS.find((item) => hay.includes(item.cert.toLowerCase())) ?? null;
}

export function allCertGuides(): CertGuide[] {
  return CERTS;
}

function dutchCopy(text: string): string {
  return text
    .replace(/Parcel sorter/g, 'Pakketsorteerder')
    .replace(/Kitchen crew/g, 'Keukenmedewerker')
    .replace(/ at /g, ' bij ')
    .replace(/ in /g, ' in ')
    .replace(/You are employed by /g, 'Je bent in dienst bij ')
    .replace(/Extra Shift is the platform, not your employer\./g, 'Extra Shift is het platform, niet je werkgever.')
    .replace(/Follow the team lead on site/g, 'Volg de teamleider op locatie')
    .replace(/Take the paid break the company sets/g, 'Neem de pauze die het bedrijf instelt')
    .replace(/Check out in the app when the shift ends/g, 'Check uit in de app als de shift eindigt')
    .replace(/Closed shoes\. Safety briefing is on site before you start\./g, 'Dichte schoenen. De veiligheidsbriefing is op locatie voordat je begint.')
    .replace(/18\+ Years/g, '18+ jaar')
    .replace(/S3 Safety Shoes/g, 'S3 veiligheidsschoenen')
    .replace(/Food Hygiene \/ HACCP/g, 'Voedselhygiëne / HACCP');
}

function loc(text: string): LocalizedText {
  return { en: text, nl: dutchCopy(text), ro: text, hu: text, pl: text };
}

function locList(items: string[]): LocalizedList {
  const nl = items.map(dutchCopy);
  return { en: items, nl, ro: items, hu: items, pl: items };
}

export function workerReady(profile: WorkerProfile): boolean {
  return workerCanApply(profile) && Boolean(profile.bsnLast4) && Boolean(profile.frameworkSigned);
}

export function appleMapsUrl(address: string, mode: 'walk' | 'bike' | 'car'): string {
  const flag = mode === 'walk' ? 'w' : mode === 'bike' ? 'c' : 'd';
  return `http://maps.apple.com/?daddr=${encodeURIComponent(address)}&dirflg=${flag}`;
}

export function shiftFromCard(card: LiveCardInput): Shift {
  const postnl = card.variant === 'postnl';
  const requirements = card.requirements ?? ['18+ Years'];
  return {
    id: card.shiftId || card.id,
    companyName: card.company,
    companyInitials: postnl ? 'PN' : card.variant === 'mcdonalds' ? 'MC' : card.company.slice(0, 2).toUpperCase(),
    companyColor: postnl ? '#F56900' : card.variant === 'mcdonalds' ? '#C8000A' : '#7A2CF5',
    companyRating: 4.8,
    reviewCount: 120,
    photoKey: postnl ? 'parcel_warehouse' : card.variant === 'mcdonalds' ? 'fast_food' : 'warehouse_labeling',
    dutchRequired: false,
    sector: postnl ? 'logistics' : 'food',
    workMode: postnl ? 'flex' : 'direct',
    title: loc(card.title),
    summary: loc(
      `${card.title} at ${card.company} in ${card.city}. You are employed by ${card.eor}. Extra Shift is the platform, not your employer.`
    ),
    tasks: locList([
      'Follow the team lead on site',
      'Take the paid break the company sets',
      'Check out in the app when the shift ends',
    ]),
    requirements: locList(requirements),
    dressCode: loc('Closed shoes. Safety briefing is on site before you start.'),
    city: card.city,
    address: card.address || `${card.company}, ${card.city}`,
    distanceKm: card.distanceKm,
    dateISO: toLocalISODate(new Date()),
    startTime: card.teamStart,
    endTime: card.end.length > 5 ? card.end.slice(0, 5) : card.end,
    durationHours: 9,
    breakMinutes: card.breakMin,
    timeOfDay: 'afternoon',
    hourlyRate: card.rate,
    travelAllowancePerKm: 0.23,
    spotsTotal: 6,
    spotsLeft: 4,
    directPayEligible: true,
    instantConfirm: true,
    acceptedLanguages: ['EN', 'NL', 'RO'],
    urgent: true,
  };
}

export const FULL_TIME_JOBS: FullTimeJob[] = [
  {
    id: 'ft-postnl',
    title: 'Warehouse operator',
    company: 'PostNL',
    agency: 'Tempo-Team',
    city: 'Tilburg',
    address: 'PostNL Sorteercentrum, Ledeboerstraat 82, Tilburg',
    salaryMonth: 2650,
    contractType: 'Agency → permanent after 7 months',
    hoursWeek: 38,
    summary: 'Permanent parcel sorting. Employed by Tempo-Team, then a direct PostNL contract. Extra Shift does not employ you.',
    variant: 'postnl',
    distanceKm: 6,
  },
  {
    id: 'ft-mcd',
    title: 'Crew member',
    company: "McDonald's",
    agency: "McDonald's",
    city: 'Rotterdam',
    address: "McDonald's, Coolsingel 44, Rotterdam",
    salaryMonth: 2400,
    contractType: 'Direct → fixed hours',
    hoursWeek: 32,
    summary: 'Kitchen and service. Direct employment by the restaurant. Breaks are set by the store, max 12 hours a day.',
    variant: 'mcdonalds',
    distanceKm: 2.1,
  },
  {
    id: 'ft-ept',
    title: 'EPT driver',
    company: 'ID Logistics',
    agency: 'Tempo-Team',
    city: 'Eindhoven',
    address: 'De Run 4200, Veldhoven',
    salaryMonth: 2900,
    contractType: 'Agency contract',
    hoursWeek: 40,
    summary: 'Reach-truck role. An EPT certificate is required — open the course link if you do not have it yet. All other shifts stay visible.',
    variant: 'plain',
    distanceKm: 28,
  },
];

export function fullTimeById(id: string): FullTimeJob | undefined {
  return FULL_TIME_JOBS.find((job) => job.id === id);
}

function seedNotices(): HomeNotice[] {
  const now = Date.now();
  const rows: Array<Pick<HomeNotice, 'id' | 'kind' | 'title' | 'body'> & { hoursAgo: number; read?: boolean }> = [
    { id: 'n-live', kind: 'live', title: 'New live shifts near Tilburg', body: 'Parcel sorter and kitchen crew are live now. Pay updates while the shift is open.', hoursAgo: 0.3 },
    { id: 'n-pay', kind: 'pay', title: 'Wage advance sent', body: 'Ninety percent of your estimated net was sent to your IBAN. The other ten percent follows with the payslip.', hoursAgo: 26 },
    { id: 'n-contract', kind: 'contract', title: 'Contract ready before you start', body: 'Every shift includes a contract, safe pay, wage tax and insurance. Extra Shift does not charge you a fee.', hoursAgo: 30, read: true },
    { id: 'n-iban', kind: 'pay', title: 'IBAN stays in your name', body: 'A change of IBAN is a request. Extra Shift approves it, and the account must be in the same name.', hoursAgo: 40 },
    { id: 'n-verify', kind: 'contract', title: 'Verification is optional', body: 'You can upload your identity document in advance. It is not required before you jump in.', hoursAgo: 50, read: true },
    { id: 'n-cancel', kind: 'live', title: 'Cancelling a shift', body: 'Open the shift you joined and cancel before it starts. Support can help if the shift has already begun.', hoursAgo: 70 },
    { id: 'n-support', kind: 'live', title: 'ES Support is in the app', body: 'Write to the AI assistant, leave a message for an agent, or email info@extrashift.nl.', hoursAgo: 90, read: true },
    { id: 'n-spots', kind: 'live', title: 'Spots update as people join', body: 'Red means 10 or fewer spots, orange means more than 10, and green means more than 20.', hoursAgo: 110 },
  ];
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    at: new Date(now - row.hoursAgo * 3600_000).toISOString(),
    read: Boolean(row.read),
  }));
}

export async function loadNotices(): Promise<HomeNotice[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTICE_KEY);
    if (!raw) {
      const seed = seedNotices();
      await AsyncStorage.setItem(NOTICE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as HomeNotice[];
    if (!Array.isArray(parsed)) return seedNotices();
    const seed = seedNotices();
    const ids = new Set(parsed.map((item) => item.id));
    const missing = seed.filter((item) => !ids.has(item.id));
    return missing.length ? [...missing, ...parsed] : parsed;
  } catch {
    return seedNotices();
  }
}

export async function saveNotices(list: HomeNotice[]): Promise<void> {
  await AsyncStorage.setItem(NOTICE_KEY, JSON.stringify(list));
}

export async function pushNotice(notice: HomeNotice): Promise<void> {
  const list = await loadNotices();
  await saveNotices([notice, ...list.filter((item) => item.id !== notice.id)]);
}
