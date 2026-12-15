import AsyncStorage from '@react-native-async-storage/async-storage';
import { toLocalISODate } from './seedShifts';
import type { LiveCardInput } from '../components/home/livePay';
import type { LocalizedList, LocalizedText, Shift, WorkerProfile } from '../types';

const NOTICE_KEY = 'extrashift_notices_v2';

export type HomeNotice = {
  id: string;
  title: string;
  body: string;
  titleNl?: string;
  bodyNl?: string;
  at: string;
  read: boolean;
  kind: 'live' | 'pay' | 'contract' | 'shift';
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

function loc(text: string): LocalizedText {
  return { en: text, nl: text, ro: text, hu: text, pl: text };
}

function locList(items: string[]): LocalizedList {
  return { en: items, nl: items, ro: items, hu: items, pl: items };
}

/** Verification is optional. A name is enough to sign a shift. */
export function workerReady(profile: WorkerProfile): boolean {
  return profile.fullName.trim().length >= 2;
}

export function workerVerified(profile: WorkerProfile): boolean {
  return Boolean(profile.idVerified && profile.idPhotoUri);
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
    spotsTotal: Math.max(6, card.spotsLeft ?? 4),
    spotsLeft: card.spotsLeft ?? 4,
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
  const day = 86400_000;
  const rows: Array<Omit<HomeNotice, 'at'> & { age: number }> = [
    {
      id: 'n-live',
      kind: 'live',
      title: 'New live shifts near Tilburg',
      titleNl: 'Nieuwe live shifts bij Tilburg',
      body: 'Parcel sorter at PostNL and kitchen crew at McDonald’s are live now. Pay on the card is the estimated net, and the instant amount is 90% of that net.',
      bodyNl: 'Pakketsorteerder bij PostNL en keukencrew bij McDonald’s zijn nu live. Het bedrag op de kaart is het geschatte netto, en direct na de shift is 90% daarvan.',
      read: false,
      age: 20 * 60_000,
    },
    {
      id: 'n-pay',
      kind: 'pay',
      title: 'Payment received',
      titleNl: 'Betaling ontvangen',
      body: 'A wage advance was sent to your bank account. The rest stays on the payslip until payroll. Extra Shift does not take a fee.',
      bodyNl: 'Een loonvoorschot is naar je rekening gestuurd. De rest blijft op de loonstrook tot de salarisbetaling. Extra Shift rekent geen fee.',
      read: false,
      age: 2 * day,
    },
    {
      id: 'n-spot',
      kind: 'shift',
      title: 'Few spots left on parcel sorter',
      titleNl: 'Weinig plekken bij de pakketsorteerder',
      body: 'The PostNL parcel sorter in Tilburg has only a few spots left for tonight. Red means few spots, orange means more than 10, green means more than 20.',
      bodyNl: 'De pakketsorteerder van PostNL in Tilburg heeft nog maar weinig plekken voor vanavond. Rood is weinig plekken, oranje is meer dan 10, groen is meer dan 20.',
      read: false,
      age: 3 * day,
    },
    {
      id: 'n-contract',
      kind: 'contract',
      title: 'Contract signed',
      titleNl: 'Contract getekend',
      body: 'Your framework contract is on file. Each shift still gets its own short contract before you join.',
      bodyNl: 'Je raamcontract staat klaar. Elke shift krijgt nog een kort contract voordat je meedoet.',
      read: true,
      age: 5 * day,
    },
    {
      id: 'n-iban',
      kind: 'pay',
      title: 'IBAN checked',
      titleNl: 'IBAN gecontroleerd',
      body: 'Payouts go to the IBAN you added at sign-up. A later change is a request we approve, and the account must be in your name.',
      bodyNl: 'Uitbetalingen gaan naar de IBAN die je bij het aanmelden hebt gezet. Een latere wijziging is een verzoek dat wij goedkeuren, en de rekening moet op jouw naam staan.',
      read: true,
      age: 6 * day,
    },
    {
      id: 'n-verify',
      kind: 'contract',
      title: 'Verification is optional',
      titleNl: 'Verificatie is optioneel',
      body: 'You can upload your ID before your first shift. It is one check, and you get a badge when it is done. You can still jump in without it.',
      bodyNl: 'Je kunt je ID uploaden vóór je eerste shift. Het is één controle, en je krijgt een badge als het af is. Je kunt ook zonder meedoen.',
      read: false,
      age: 8 * day,
    },
    {
      id: 'n-kitchen',
      kind: 'live',
      title: 'Kitchen crew still open',
      titleNl: 'Keukencrew nog open',
      body: 'McDonald’s Tilburg still has spots for kitchen crew. Bring closed shoes. The safety briefing is on site.',
      bodyNl: 'McDonald’s Tilburg heeft nog plekken voor keukencrew. Neem dichte schoenen mee. De veiligheidsbriefing is ter plekke.',
      read: true,
      age: 9 * day,
    },
    {
      id: 'n-full',
      kind: 'shift',
      title: 'Full-time warehouse role',
      titleNl: 'Vaste magazijnfunctie',
      body: 'PostNL via Tempo-Team is hiring a warehouse operator in Tilburg. Full-time roles stay on the Full-Time tab.',
      bodyNl: 'PostNL via Tempo-Team zoekt een magazijnmedewerker in Tilburg. Vaste functies blijven op het tabblad Full-Time.',
      read: true,
      age: 11 * day,
    },
    {
      id: 'n-lang',
      kind: 'shift',
      title: 'English and Nederlands',
      titleNl: 'Engels en Nederlands',
      body: 'The app is available in English and Dutch. Change it with the flag at the top. It switches straight away.',
      bodyNl: 'De app is beschikbaar in het Engels en het Nederlands. Verander de taal met de vlag bovenaan. Het wisselt meteen.',
      read: true,
      age: 12 * day,
    },
    {
      id: 'n-mail',
      kind: 'contract',
      title: 'Email support',
      titleNl: 'E-mail support',
      body: 'Questions go to info@extrashift.nl. Extra Shift, Aphroditestraat 35, 5047 TW Tilburg. KVK 42249586.',
      bodyNl: 'Vragen gaan naar info@extrashift.nl. Extra Shift, Aphroditestraat 35, 5047 TW Tilburg. KVK 42249586.',
      read: false,
      age: 14 * day,
    },
  ];
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    titleNl: row.titleNl,
    body: row.body,
    bodyNl: row.bodyNl,
    read: row.read,
    at: new Date(now - row.age).toISOString(),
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
    return Array.isArray(parsed) ? parsed : seedNotices();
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
