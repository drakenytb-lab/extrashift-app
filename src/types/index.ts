export type LanguageCode = 'en' | 'nl' | 'ro' | 'hu' | 'pl';

export interface LanguageOption {
  code: LanguageCode;
  shortCode: string;
  nativeName: string;
  flag: string;
  locale: string;
}

export type UserRole = 'worker' | 'company';

export type SectorId =
  | 'logistics'
  | 'production'
  | 'food'
  | 'cleaning'
  | 'hospitality'
  | 'engineering'
  | 'transport';

export type WorkMode = 'flex' | 'direct';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type SortOption = 'recommended' | 'rate_desc' | 'earliest' | 'closest';

export type ShiftPhotoKey =
  | 'retail'
  | 'events'
  | 'catering'
  | 'hotel'
  | 'delivery_bike'
  | 'parcel_warehouse'
  | 'ept_forklift'
  | 'warehouse_labeling'
  | 'fast_food'
  | 'barista'
  | 'hospitality_kitchen'
  | 'bakery_food'
  | 'delivery_van'
  | 'grocery_picking'
  | 'cleaning'
  | 'engineering';

export type ShiftApplicationStatus =
  | 'pending'
  | 'selected'
  | 'confirmed'
  | 'checked_in'
  | 'submitted'
  | 'approved'
  | 'paid'
  | 'cancelled';

export type CompanyApplicantStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'checked_in'
  | 'hours_submitted'
  | 'hours_approved';

export type LocalizedText = Record<LanguageCode, string>;
export type LocalizedList = Record<LanguageCode, string[]>;

export interface Shift {
  id: string;
  companyName: string;
  companyInitials: string;
  companyColor: string;
  companyRating: number;
  reviewCount: number;
  isCompanyOwned?: boolean;
  photoKey: ShiftPhotoKey;
  customPhotoUri?: string;
  dutchRequired: boolean;
  sector: SectorId;
  workMode: WorkMode;
  title: LocalizedText;
  summary: LocalizedText;
  tasks: LocalizedList;
  requirements: LocalizedList;
  dressCode: LocalizedText;
  city: string;
  address: string;
  distanceKm: number;
  dateISO: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  breakMinutes: number;
  timeOfDay: TimeOfDay;
  hourlyRate: number;
  travelAllowancePerKm: number;
  spotsTotal: number;
  spotsLeft: number;
  directPayEligible: boolean;
  instantConfirm: boolean;
  acceptedLanguages: string[];
}

export interface ShiftApplication {
  id: string;
  shiftId: string;
  status: ShiftApplicationStatus;
  appliedAt: string;
  note?: string;
  /** How long the worker asked the application to stay open, in hours. */
  activeForHours?: number;
  checkedInAt?: string;
  checkedOutAt?: string;
  workedMinutes?: number;
  breakMinutes?: number;
  grossEarnings?: number;
  travelCompensation?: number;
  payoutId?: string;
  workerRating?: number;
}

export interface CompanyApplicant {
  id: string;
  shiftId: string;
  flexerName: string;
  flexerInitials: string;
  avatarColor: string;
  avatarUri?: string;
  rating: number;
  reliabilityScore: number;
  completedShifts: number;
  languages: string[];
  certificates: string[];
  note: string;
  localizedNote?: LocalizedText;
  status: CompanyApplicantStatus;
  appliedAt: string;
  workedHours?: number;
  breakMinutes?: number;
  totalCost?: number;
  companyRating?: number;
  isCurrentUser?: boolean;
}

export interface CompanyProfile {
  companyName: string;
  initials: string;
  city: string;
  address: string;
  kvkNumber: string;
  rating: number;
  reviewCount: number;
  directPayEnabled: boolean;
  monthlySpend: number;
  hoursFilled: number;
  avgHourlyRate: number;
  accountManagerName: string;
  coverPhotoUri?: string;
}

export interface NewShiftDraft {
  sector: SectorId;
  title: string;
  summary: string;
  city: string;
  address: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  breakMinutes: number;
  timeOfDay: TimeOfDay;
  hourlyRate: number;
  spotsTotal: number;
  workMode: WorkMode;
  directPayEligible: boolean;
  instantConfirm: boolean;
  dutchRequired: boolean;
  requirements: string[];
  photoKey?: ShiftPhotoKey;
  customPhotoUri?: string;
  acceptedLanguages: string[];
}

export interface PayoutRecord {
  id: string;
  createdAt: string;
  type: 'directpay' | 'standard';
  applicationIds: string[];
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  ibanMasked: string;
  status: 'paid' | 'processing';
}

export interface ChatMessage {
  id: string;
  sender: 'worker' | 'counterparty';
  text: string;
  localizedText?: LocalizedText;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  title: string;
  subtitle: LocalizedText;
  initials: string;
  accentColor: string;
  isSupport?: boolean;
  shiftId?: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface WorkerProfile {
  fullName: string;
  city: string;
  phone: string;
  email: string;
  avatarUri?: string;
  iban: string;
  kvkNumber: string;
  btwNumber: string;
  workMode: WorkMode;
  preferredSectors: SectorId[];
  certificates: string[];
  idVerified: boolean;
  /** Last 4 characters only. The full document number is never stored. */
  idDocumentLast4?: string;
  /** Last 4 digits only. The full BSN is never stored. */
  bsnLast4?: string;
  rating: number;
  reliabilityScore: number;
  completedShiftsCount: number;
}

export interface ShiftFilters {
  query: string;
  selectedDate: string | null; // YYYY-MM-DD or null for All
  sector: SectorId | 'all';
  sort: SortOption;
  minRate: number;
  maxDistanceKm: number | null;
  timeOfDay: TimeOfDay | 'all';
  workMode: WorkMode | 'all';
  directPayOnly: boolean;
  instantConfirmOnly: boolean;
  noDutchOnly: boolean;
}

export interface RegisteredWorkerAccount {
  email: string;
  fullName: string;
  city: string;
  phone?: string;
}

export interface AppState {
  language: LanguageCode;
  languageSelected: boolean;
  onboardingComplete: boolean;
  activeRole: UserRole;
  profile: WorkerProfile;
  companyProfile: CompanyProfile;
  registeredWorkers?: RegisteredWorkerAccount[];
  savedShiftIds: string[];
  shifts: Shift[];
  applications: ShiftApplication[];
  companyApplicants: CompanyApplicant[];
  payouts: PayoutRecord[];
  threads: ChatThread[];
  filters: ShiftFilters;
}
