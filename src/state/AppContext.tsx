import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { brandConfig } from '../config/brand';
import { meetsMinimumWage } from '../config/wage';
import { createSeedData, DEFAULT_FILTERS, EMPTY_WORKER_PROFILE, toLocalISODate } from '../data/seedShifts';
import { SECTOR_DEFAULT_PHOTO } from '../data/shiftPhotos';
import { getTranslations, normalizeLanguage, type TranslationSchema } from '../i18n';
import { detectDefaultWorkerLanguage, readWebEntry } from '../lib/deviceLanguage';
import { supabase } from '../lib/supabaseClient';
import { workerSeesApplication } from '../lib/ownership';
import { isValidIban } from '../utils/iban';
import {
  pullMarketplace,
  pushApplication,
  pushApplicationStatus,
  pushCompany,
  confirmPayoutReceived as pushPayoutPaid,
  pushPayout,
  pushShift,
  pushVerification,
  pushWorkerProfile,
} from '../services/sync';
import { applyShotUrl, getShot } from '../shot/iosShot';
import type {
  AppState,
  CompanyApplicant,
  CompanyProfile,
  LanguageCode,
  LocalAccount,
  NewShiftDraft,
  PayoutRecord,
  RegisteredWorkerAccount,
  Shift,
  ShiftApplication,
  ShiftFilters,
  UserRole,
  WorkerProfile,
} from '../types';

const STORAGE_KEY = 'extrashift_state_v1';

interface AppContextValue {
  hydrated: boolean;
  state: AppState;
  t: TranslationSchema;
  setLanguage: (lang: LanguageCode, markSelected?: boolean) => void;
  setActiveRole: (role: UserRole) => void;
  completeOnboarding: (
    updates: Partial<WorkerProfile>,
    role?: UserRole,
    options?: { freshWorker?: boolean; sessionEmail?: string }
  ) => void;
  applyE2eSession: (mode: 'worker' | 'worker-live' | 'employer') => void;
  updateProfile: (updates: Partial<WorkerProfile>) => void;
  updateCompanyProfile: (updates: Partial<CompanyProfile>) => void;
  updateCompanyCoverPhoto: (uri: string | undefined) => void;
  registerWorkerAccount: (account: RegisteredWorkerAccount) => void;
  signUpLocal: (account: LocalAccount) => boolean;
  signInLocal: (email: string, password: string) => boolean;
  logout: () => void;
  toggleSpokenLanguage: (language: string) => void;
  raiseLivePay: (shiftId: string, nextRate: number) => boolean;
  setShiftUrgent: (shiftId: string, urgent: boolean) => void;
  settleApplicant: (applicantId: string, outcome: 'completed' | 'no_show') => void;
  refreshRemote: () => Promise<{ ok: boolean; verificationStatus?: string; error?: string }>;
  rateShift: (applicationId: string, rating: number) => void;
  clearLandOnProfile: () => void;
  syncError: string | null;
  clearSyncError: () => void;
  reportSyncError: (message: string) => void;
  toggleCertificate: (cert: string) => void;
  toggleSaveShift: (shiftId: string) => void;
  applyToShift: (
    shiftId: string,
    note?: string,
    options?: { activeForHours?: number; idSuffix?: string }
  ) => ShiftApplication | null;
  confirmShiftAgreement: (applicationId: string) => void;
  simulateClientSelected: (applicationId: string) => void;
  cancelApplication: (applicationId: string) => void;
  demoApproveApplication: (applicationId: string) => void;
  checkInShift: (applicationId: string) => void;
  checkOutShift: (
    applicationId: string,
    workedMinutes: number,
    breakMinutes: number,
    workerRating: number
  ) => void;
  demoApproveHours: (applicationId: string) => void;
  requestDirectPay: () => PayoutRecord | null;
  confirmTransferReceived: (payoutId: string) => void;
  publishCompanyShift: (draft: NewShiftDraft) => Shift | null;
  reviewCompanyApplicant: (applicantId: string, decision: 'accepted' | 'declined') => void;
  approveCompanyTimesheet: (applicantId: string, companyRating: number) => void;
  openOrCreateApplicantThread: (applicant: CompanyApplicant) => string;
  sendChatMessage: (threadId: string, text: string) => void;
  markThreadRead: (threadId: string) => void;
  openOrCreateShiftThread: (shift: Shift) => string;
  joinShiftNow: (shift: Shift) => string | null;
  submitVerification: (input: {
    bsnLast4: string;
    rightToWorkNl: boolean;
    idPhotoUri?: string;
    personaInquiryId?: string;
    personaStatus?: string;
    status?: 'pending' | 'approved' | 'verified' | 'rejected';
  }) => Promise<string | null>;
  ensureShift: (shift: Shift) => void;
  setFilters: (patch: Partial<ShiftFilters>) => void;
  resetFilters: () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'ES').toUpperCase();
}

function withAccount(prev: AppState, account: LocalAccount): AppState {
  const email = account.email.trim().toLowerCase();
  const next: AppState = {
    ...prev,
    onboardingComplete: true,
    activeRole: account.role,
    sessionEmail: email,
  };
  if (account.role === 'company') {
    const companyName = account.companyName?.trim() || prev.companyProfile.companyName;
    return {
      ...next,
      companyProfile: {
        ...prev.companyProfile,
        companyName,
        initials: initialsFrom(companyName),
        city: account.city || prev.companyProfile.city,
        address: account.address || account.city || prev.companyProfile.address,
        kvkNumber: account.kvkNumber || '',
        email,
        logoUri: account.logoUri,
        monthlySpend: 0,
        hoursFilled: 0,
        avgHourlyRate: 0,
        rating: 0,
        reviewCount: 0,
      },
    };
  }
  return {
    ...next,
    profile: {
      ...prev.profile,
      fullName: account.fullName || '',
      city: account.city || '',
      phone: account.phone || '',
      email,
      certificates: account.certificates ?? [],
      languagesSpoken: account.languagesSpoken ?? ['English'],
      iban: '',
      kvkNumber: '',
      btwNumber: '',
      idVerified: false,
      rating: 0,
      reliabilityScore: 100,
      completedShiftsCount: 0,
      preferredSectors: [],
      workMode: 'flex',
    },
  };
}

function isSeedMoneyApp(app: ShiftApplication): boolean {
  return app.id.startsWith('app-approved') || app.id.startsWith('app-paid') || app.id.startsWith('app-selected') || app.id.startsWith('app-confirmed') || app.id.startsWith('app-pending');
}

function mergeRemoteState(prev: AppState, bundle: {
  shifts: Shift[];
  applications: ShiftApplication[];
  applicants: CompanyApplicant[];
  company: Partial<CompanyProfile> | null;
  payouts?: PayoutRecord[];
  verification?: Partial<WorkerProfile> | null;
  workerProfile?: Partial<WorkerProfile> | null;
}): AppState {
  const shiftIds = new Set(bundle.shifts.map((shift) => shift.id));
  const liveWorker = Boolean(prev.sessionEmail);
  const remoteApps = bundle.applications;
  const keptLocal = liveWorker
    ? prev.applications.filter((app) => !isSeedMoneyApp(app) && !remoteApps.some((remote) => remote.id === app.id))
    : prev.applications.filter((app) => !remoteApps.some((remote) => remote.id === app.id));
  const applicantIds = new Set(bundle.applicants.map((app) => app.id));
  const payoutIds = new Set((bundle.payouts ?? []).map((item) => item.id));
  return {
    ...prev,
    shifts: [...bundle.shifts, ...prev.shifts.filter((shift) => !shiftIds.has(shift.id))],
    applications: [...remoteApps, ...keptLocal],
    companyApplicants: [
      ...bundle.applicants,
      ...prev.companyApplicants.filter((app) => !applicantIds.has(app.id)),
    ],
    payouts: liveWorker
      ? [...(bundle.payouts ?? []), ...prev.payouts.filter((item) => !item.id.startsWith('payout-seed') && !payoutIds.has(item.id))]
      : prev.payouts,
    companyProfile: bundle.company ? { ...prev.companyProfile, ...bundle.company } : prev.companyProfile,
    profile: (() => {
      const hydrated = { ...prev.profile, ...(bundle.workerProfile ?? {}) };
      if (bundle.verification) return { ...hydrated, ...bundle.verification };
      if (!liveWorker) return hydrated;
      return {
        ...hydrated,
        verificationStatus: 'none' as const,
        idVerified: false,
        personaInquiryId: undefined,
        personaStatus: undefined,
        bsnLast4: undefined,
        rightToWorkNl: false,
        idPhotoUri: undefined,
        verificationNote: undefined,
      };
    })(),
  };
}

function patchLocalAccount(prev: AppState, patch: Partial<LocalAccount>): LocalAccount[] {
  const email = prev.sessionEmail.trim().toLowerCase();
  return (prev.localAccounts ?? []).map((account) =>
    account.email === email ? { ...account, ...patch } : account
  );
}

function buildInitialState(): AppState {
  const seed = createSeedData();
  const shot = getShot();
  const shotMoney = shot?.screen === 'money' || shot?.screen === 'money-sheet' || shot?.screen === 'payouts' || shot?.screen === 'profile';
  return {
    language: 'en',
    languageSelected: true,
    onboardingComplete: Boolean(shot) && shot?.screen !== 'login' && shot?.screen !== 'details' && shot?.screen !== 'country',
    activeRole: 'worker',
    sessionEmail: '',
    localAccounts: [],
    registeredWorkers: [],
    ...seed,
    ...(shotMoney
      ? {
          applications: shot?.screen === 'money'
            ? seed.applications.filter((app) => app.status === 'confirmed')
            : [],
          payouts: [],
          profile: { ...seed.profile, completedShiftsCount: 0, rating: 0 },
        }
      : {}),
    ...(shot?.screen === 'verify-progress'
      ? {
          profile: {
            ...seed.profile,
            verificationStatus: 'pending' as const,
            personaInquiryId: 'inq_shot_preview',
            bsnLast4: '6789',
            rightToWorkNl: true,
            idVerified: false,
          },
        }
      : {}),
  };
}

function correctedFullName(fullName: string | undefined, _email?: string): string {
  return (fullName || '').trim().replace(/\s+/g, ' ');
}

function keepUpcoming(shifts: Shift[]): Shift[] {
  const today = toLocalISODate(new Date());
  return shifts.map((shift) =>
    shift.spotsLeft > 0 && shift.dateISO < today ? { ...shift, dateISO: today } : shift
  );
}

function maskIban(iban: string): string {
  const clean = iban.replace(/\s+/g, '');
  if (clean.length < 8) return iban;
  return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(buildInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const noteSync = (message: string | null) => setSyncError(message);
  const autoReplyTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const profileRef = useRef(state.profile);
  profileRef.current = state.profile;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const entry = readWebEntry();
        const entryLanguage: LanguageCode =
          entry.portal === 'employer'
            ? (entry.lang ?? 'nl')
            : detectDefaultWorkerLanguage();
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          const freshSeed = createSeedData();
          setState((prev) => ({
            ...prev,
            ...parsed,
            sessionEmail: parsed.sessionEmail ?? '',
            localAccounts: Array.isArray(parsed.localAccounts) ? parsed.localAccounts : [],
            landOnProfile: false,
            language: normalizeLanguage(
              entry.lang ?? (entry.portal === 'employer' ? entryLanguage : (parsed.language ?? prev.language))
            ),
            ...(getShot()?.screen === 'login'
              ? { onboardingComplete: false, languageSelected: true }
              : getShot()
                ? { onboardingComplete: true, activeRole: 'worker' as const, languageSelected: true }
                : {}),
            // Refresh shifts list if empty while preserving user applications & settings
            profile: {
              ...prev.profile,
              ...(parsed.profile ?? {}),
              fullName: correctedFullName(
                parsed.profile?.fullName || prev.profile.fullName,
                parsed.profile?.email || parsed.sessionEmail || prev.profile.email
              ),
            },
            shifts: keepUpcoming(
              Array.isArray(parsed.shifts) && parsed.shifts.length > 0 ? parsed.shifts : freshSeed.shifts
            ),
            filters: {
              ...DEFAULT_FILTERS,
              ...(parsed.filters ?? {}),
              // Always pre-select today whenever the app opens
              selectedDate: toLocalISODate(new Date()),
            },
          }));
        } else if (active) {
          setState((prev) => ({
            ...prev,
            language: entry.lang ?? entryLanguage,
            languageSelected: true,
          }));
        }
      } catch {
        // Fallback silently to fresh seed data
      } finally {
        if (active) setHydrated(true);
      }
    })();

    return () => {
      active = false;
      autoReplyTimers.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    const open = (url: string | null | undefined) => {
      if (url?.includes('verification-complete')) {
        const parsed = (() => {
          try {
            const next = new URL(url);
            return {
              inquiryId: next.searchParams.get('inquiry-id') || '',
              status: next.searchParams.get('status') || '',
            };
          } catch {
            return null;
          }
        })();
        if (parsed) {
          const rejected = parsed.status === 'failed' || parsed.status === 'declined';
          const nextStatus = rejected ? 'rejected' : 'pending';
          const currentProfile = profileRef.current;
          void pushVerification({
            bsnLast4: currentProfile.bsnLast4 || '',
            rightToWorkNl: Boolean(currentProfile.rightToWorkNl),
            personaInquiryId: parsed.inquiryId || currentProfile.personaInquiryId,
            personaStatus: parsed.status || currentProfile.personaStatus,
            status: nextStatus,
          }).then((error) => {
            if (error) setSyncError(error);
          });
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              personaInquiryId: parsed.inquiryId || prev.profile.personaInquiryId,
              personaStatus: parsed.status || prev.profile.personaStatus,
              verificationStatus: nextStatus,
              idVerified: false,
            },
          }));
        }
      }
      if (!url || !applyShotUrl(url)) return;
      setState((prev) => ({
        ...prev,
        onboardingComplete: getShot()?.screen === 'login' ? false : true,
        activeRole: 'worker',
        languageSelected: true,
      }));
    };
    Linking.getInitialURL().then(open).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => open(event.url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, landOnProfile: false })).catch(() => {});
  }, [state, hydrated]);

  const setLanguage = (lang: LanguageCode, markSelected = true) => {
    setState((prev) => ({
      ...prev,
      language: normalizeLanguage(lang),
      languageSelected: markSelected ? true : prev.languageSelected,
    }));
  };

  const setActiveRole = (role: UserRole) => {
    setState((prev) => ({
      ...prev,
      activeRole: role,
    }));
  };

  const completeOnboarding = (
    updates: Partial<WorkerProfile>,
    role?: UserRole,
    options?: { freshWorker?: boolean; sessionEmail?: string }
  ) => {
    setState((prev) => ({
      ...prev,
      onboardingComplete: true,
      activeRole: role ?? prev.activeRole,
      sessionEmail: (options?.sessionEmail || updates.email || prev.sessionEmail || '')
        .trim()
        .toLowerCase(),
      landOnProfile: true,
      profile: {
        ...(options?.freshWorker ? EMPTY_WORKER_PROFILE : prev.profile),
        ...updates,
        fullName: correctedFullName(
          updates.fullName || (options?.freshWorker ? '' : prev.profile.fullName),
          updates.email || options?.sessionEmail || (options?.freshWorker ? '' : prev.profile.email)
        ),
      },
      ...(options?.freshWorker
        ? {
            payouts: [],
            savedShiftIds: [],
            applications: [],
            threads: [],
            profile: {
              ...EMPTY_WORKER_PROFILE,
              ...updates,
              email: (updates.email || options?.sessionEmail || '').trim().toLowerCase(),
              fullName: correctedFullName(updates.fullName || '', updates.email || options?.sessionEmail || ''),
              completedShiftsCount: 0,
              rating: 0,
              idVerified: false,
              verificationStatus: 'none' as const,
              bsnLast4: undefined,
              rightToWorkNl: false,
              personaInquiryId: undefined,
              personaStatus: undefined,
              idPhotoUri: undefined,
              verificationNote: undefined,
              ibanPending: undefined,
              avatarUri: undefined,
              coverUri: undefined,
              city: updates.city || '',
              iban: updates.iban || '',
            },
          }
        : {}),
    }));
  };

  const updateProfile = (updates: Partial<WorkerProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...updates,
        ...(updates.fullName != null
          ? { fullName: correctedFullName(updates.fullName, updates.email || prev.profile.email || prev.sessionEmail) }
          : {}),
      },
      localAccounts: patchLocalAccount(prev, {
        fullName: updates.fullName,
        city: updates.city,
        phone: updates.phone,
        certificates: updates.certificates,
        languagesSpoken: updates.languagesSpoken,
      }),
    }));
    void pushWorkerProfile({ ...state.profile, ...updates }).then(noteSync);
  };

  const updateCompanyProfile = (updates: Partial<CompanyProfile>) => {
    setState((prev) => {
      const nextName = updates.companyName?.trim();
      let nextInitials = updates.initials ?? prev.companyProfile.initials;
      if (nextName) {
        const parts = nextName.split(/\s+/).filter(Boolean);
        nextInitials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : nextName.slice(0, 2).toUpperCase();
      }
      const nextProfile = {
        ...prev.companyProfile,
        ...updates,
        initials: nextInitials,
      };
      const email = prev.sessionEmail.trim().toLowerCase();
      return {
        ...prev,
        companyProfile: nextProfile,
        localAccounts: patchLocalAccount(prev, {
          companyName: nextProfile.companyName,
          city: nextProfile.city,
          address: nextProfile.address,
          kvkNumber: nextProfile.kvkNumber,
          logoUri: nextProfile.logoUri,
        }),
        shifts: nextName
          ? prev.shifts.map((shift) =>
              shift.ownerEmail && shift.ownerEmail.toLowerCase() === email
                ? {
                    ...shift,
                    companyName: nextName.replace(/\s*B\.V\.$/, ''),
                    companyInitials: nextInitials,
                    companyColor: '#7C3AED',
                  }
                : shift
            )
          : prev.shifts,
      };
    });
  };

  const updateCompanyCoverPhoto = (uri: string | undefined) => {
    setState((prev) => ({
      ...prev,
      companyProfile: {
        ...prev.companyProfile,
        coverPhotoUri: uri,
      },
      shifts: prev.shifts.map((s) =>
        s.ownerEmail && s.ownerEmail.toLowerCase() === prev.sessionEmail.toLowerCase()
          ? { ...s, customPhotoUri: uri }
          : s
      ),
    }));
  };

  const registerWorkerAccount = (account: RegisteredWorkerAccount) => {
    const cleanEmail = account.email.trim().toLowerCase();
    setState((prev) => {
      const existing = prev.registeredWorkers ?? [];
      const filtered = existing.filter((w) => w.email.trim().toLowerCase() !== cleanEmail);
      return {
        ...prev,
        registeredWorkers: [...filtered, { ...account, email: cleanEmail }],
      };
    });
  };

  const signUpLocal = (account: LocalAccount): boolean => {
    const email = account.email.trim().toLowerCase();
    if (!email || account.password.trim().length < 6) return false;
    if ((state.localAccounts ?? []).some((item) => item.email === email)) return false;
    const stored: LocalAccount = { ...account, email };
    setState((prev) => {
      if ((prev.localAccounts ?? []).some((item) => item.email === email)) return prev;
      return {
        ...withAccount(prev, stored),
        localAccounts: [...(prev.localAccounts ?? []), stored],
      };
    });
    return true;
  };

  const signInLocal = (emailRaw: string, password: string): boolean => {
    const email = emailRaw.trim().toLowerCase();
    const account = (state.localAccounts ?? []).find(
      (item) => item.email === email && item.password === password
    );
    if (!account) return false;
    setState((prev) => withAccount(prev, account));
    return true;
  };

  const applyE2eSession = (mode: 'worker' | 'worker-live' | 'employer') => {
    if (mode === 'employer') {
      setState((prev) => ({
        ...prev,
        onboardingComplete: true,
        activeRole: 'company',
        languageSelected: true,
        landOnProfile: false,
        sessionEmail: '',
        companyProfile: {
          ...prev.companyProfile,
          companyName: 'PostNL',
          city: 'Tilburg',
          address: 'Ledeboerstraat 82, Tilburg',
          kvkNumber: '00000002',
          email: 'e2e-employer@demo.extrashift.app',
        },
      }));
      return;
    }
    const live = mode === 'worker-live';
    setState((prev) => ({
      ...prev,
      onboardingComplete: true,
      activeRole: 'worker',
      languageSelected: true,
      landOnProfile: false,
      sessionEmail: live ? 'e2e-worker@demo.extrashift.app' : '',
      applications: [],
      payouts: [],
      profile: {
        ...prev.profile,
        fullName: 'Marc Nowak',
        city: 'Tilburg',
        phone: '+31 6 0000 0002',
        email: 'e2e-worker@demo.extrashift.app',
        iban: 'NL91ABNA0417164300',
        idVerified: true,
        verificationStatus: 'verified',
        rightToWorkNl: true,
        certificates: ['S3 Safety Shoes', 'EPT / Forklift Cert'],
        languagesSpoken: ['English', 'Dutch'],
        rating: 4.8,
        reliabilityScore: 100,
        completedShiftsCount: 3,
      },
    }));
  };

  const logout = () => {
    setState((prev) => {
      if (prev.activeRole === 'worker' && typeof window !== 'undefined' && window.history) {
        const url = new URL(window.location.href);
        url.searchParams.delete('portal');
        url.searchParams.delete('lang');
        const search = url.searchParams.toString();
        window.history.replaceState({}, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`);
      }
      const next = {
        ...prev,
        onboardingComplete: false,
        sessionEmail: '',
        profile: { ...EMPTY_WORKER_PROFILE },
        applications: [],
        payouts: [],
        savedShiftIds: [],
        threads: [],
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    if (supabase) void supabase.auth.signOut();
  };

  const refreshRemote = React.useCallback(async () => {
    try {
      const bundle = await pullMarketplace();
      if (!bundle) return { ok: true, verificationStatus: state.profile.verificationStatus };
      setState((prev) => mergeRemoteState(prev, bundle));
      const verificationStatus = bundle.verification?.verificationStatus ?? state.profile.verificationStatus;
      return { ok: true, verificationStatus };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not refresh from Supabase.';
      setSyncError(message);
      return { ok: false, error: message };
    }
  }, [state.profile.verificationStatus]);

  useEffect(() => {
    if (!hydrated || !supabase) return;
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active || !data.session) return;
      try {
        const bundle = await pullMarketplace();
        if (!active || !bundle) return;
        setState((prev) => mergeRemoteState(prev, bundle));
      } catch (error) {
        if (active) setSyncError(error instanceof Error ? error.message : 'Could not refresh from Supabase.');
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrated]);

  const toggleCertificate = (cert: string) => {
    setState((prev) => {
      const exists = prev.profile.certificates.includes(cert);
      const next = exists
        ? prev.profile.certificates.filter((c) => c !== cert)
        : [...prev.profile.certificates, cert];
      return {
        ...prev,
        profile: { ...prev.profile, certificates: next },
        localAccounts: patchLocalAccount(prev, { certificates: next }),
      };
    });
  };

  const toggleSpokenLanguage = (language: string) => {
    setState((prev) => {
      const current = prev.profile.languagesSpoken ?? [];
      const next = current.includes(language)
        ? current.filter((item) => item !== language)
        : [...current, language];
      return {
        ...prev,
        profile: { ...prev.profile, languagesSpoken: next },
        localAccounts: patchLocalAccount(prev, { languagesSpoken: next }),
      };
    });
  };

  const toggleSaveShift = (shiftId: string) => {
    setState((prev) => {
      const exists = prev.savedShiftIds.includes(shiftId);
      return {
        ...prev,
        savedShiftIds: exists
          ? prev.savedShiftIds.filter((id) => id !== shiftId)
          : [...prev.savedShiftIds, shiftId],
      };
    });
  };

  const applyToShift = (
    shiftId: string,
    note?: string,
    options?: { activeForHours?: number; idSuffix?: string }
  ): ShiftApplication | null => {
    const shift = state.shifts.find((s) => s.id === shiftId);
    if (!shift || shift.spotsLeft <= 0) return null;

    const existing = state.applications.find(
      (a) =>
        a.shiftId === shiftId &&
        a.status !== 'cancelled' &&
        workerSeesApplication(a, state.sessionEmail || state.profile.email)
    );
    if (existing) {
      return existing;
    }
    const cancelled = state.applications.find(
      (a) => a.shiftId === shiftId && a.status === 'cancelled' && workerSeesApplication(a, state.sessionEmail || state.profile.email)
    );

    const viewerEmail = (state.sessionEmail || state.profile.email).trim().toLowerCase();
    const displayName = state.profile.fullName.trim() || state.profile.email || 'Extra Shift';
    const workerInitials =
      displayName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'ES';
    const created: ShiftApplication = {
      id: cancelled?.id || `app-${Date.now()}-${options?.idSuffix ?? '0'}`,
      shiftId,
      status: 'pending',
      appliedAt: new Date().toISOString(),
      note: note?.trim() || undefined,
      activeForHours: options?.activeForHours,
      workerEmail: viewerEmail,
    };
    const mirroredApplicant: CompanyApplicant | null = shift.isCompanyOwned
      ? {
          id: `ca-user-${created.id}`,
          shiftId,
          flexerName: displayName,
          flexerInitials: workerInitials,
          avatarColor: '#111114',
          rating: state.profile.rating,
          reliabilityScore: state.profile.reliabilityScore,
          completedShifts: state.profile.completedShiftsCount,
          languages: state.profile.languagesSpoken?.length
            ? state.profile.languagesSpoken
            : [state.language.toUpperCase(), 'EN'],
          certificates: state.profile.certificates,
          note: note?.trim() || 'Applied via Extra Shift.',
          localizedNote: note?.trim()
            ? undefined
            : {
                en: 'Applied via Extra Shift.',
                nl: 'Aangemeld via Extra Shift.',
                ro: 'Aplicat prin Extra Shift.',
                hu: 'Jelentkezés az Extra Shiften.',
                pl: 'Zgłoszenie przez Extra Shift.',
              },
          status: 'pending',
          appliedAt: created.appliedAt,
          isCurrentUser: true,
          workerEmail: viewerEmail,
          applicationId: created.id,
        }
      : null;

    setState((prev) => {
      const viewer = (prev.sessionEmail || prev.profile.email).trim().toLowerCase();
      if (
        prev.applications.some(
          (a) => a.shiftId === shiftId && a.status !== 'cancelled' && workerSeesApplication(a, viewer)
        )
      ) {
        return prev;
      }
      return {
        ...prev,
        applications: [created, ...prev.applications],
        companyApplicants: mirroredApplicant
          ? [mirroredApplicant, ...prev.companyApplicants]
          : prev.companyApplicants,
      };
    });

    void pushApplication(created, mirroredApplicant).then(noteSync);
    return created;
  };

  const joinShiftNow = (shift: Shift): string | null => {
    const viewerEmail = (state.sessionEmail || state.profile.email).trim().toLowerCase();
    const existing = state.applications.find(
      (a) =>
        a.shiftId === shift.id &&
        a.status !== 'cancelled' &&
        workerSeesApplication(a, viewerEmail)
    );
    if (existing) {
      if (existing.status === 'pending' || existing.status === 'selected') {
        const confirmed = { ...existing, status: 'confirmed' as const };
        setState((prev) => ({
          ...prev,
          applications: prev.applications.map((item) =>
            item.id === existing.id ? confirmed : item
          ),
        }));
        void pushApplication(confirmed, null).then(noteSync);
      }
      return existing.id;
    }

    const cancelled = state.applications.find(
      (a) => a.shiftId === shift.id && a.status === 'cancelled' && workerSeesApplication(a, viewerEmail)
    );
    const created: ShiftApplication = {
      id: cancelled?.id || `app-${Date.now()}`,
      shiftId: shift.id,
      status: 'confirmed',
      appliedAt: new Date().toISOString(),
      note: 'Joined from the live board. No call.',
      workerEmail: viewerEmail,
    };

    setState((prev) => {
      const viewer = (prev.sessionEmail || prev.profile.email).trim().toLowerCase();
      if (
        prev.applications.some(
          (a) => a.shiftId === shift.id && a.status !== 'cancelled' && workerSeesApplication(a, viewer)
        )
      ) {
        return prev;
      }
      const already = prev.shifts.some((item) => item.id === shift.id);
      const shifts = already
        ? prev.shifts.map((item) =>
            item.id === shift.id
              ? { ...item, ...shift, spotsLeft: Math.max(0, item.spotsLeft - 1) }
              : item
          )
        : [{ ...shift, spotsLeft: Math.max(0, shift.spotsLeft - 1) }, ...prev.shifts];
      return {
        ...prev,
        shifts,
        applications: [created, ...prev.applications],
      };
    });

    void pushApplication(created, null).then(noteSync);
    return created.id;
  };

  const submitVerification = async (input: {
    bsnLast4: string;
    rightToWorkNl: boolean;
    idPhotoUri?: string;
    personaInquiryId?: string;
    personaStatus?: string;
    status?: 'pending' | 'approved' | 'verified' | 'rejected';
  }): Promise<string | null> => {
    const error = await pushVerification({ ...input, status: input.status === 'rejected' ? 'rejected' : 'pending' });
    if (error) return error;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        bsnLast4: input.bsnLast4,
        rightToWorkNl: input.rightToWorkNl,
        idPhotoUri: input.idPhotoUri,
        personaInquiryId: input.personaInquiryId,
        personaStatus: input.personaStatus,
        idVerified: false,
        verificationStatus: input.status === 'rejected' ? 'rejected' : 'pending',
      },
    }));
    return null;
  };

  const ensureShift = (shift: Shift) => {
    setState((prev) => {
      const index = prev.shifts.findIndex((item) => item.id === shift.id);
      if (index === -1) return { ...prev, shifts: [shift, ...prev.shifts] };
      const current = prev.shifts[index];
      if (current.startTime === shift.startTime && current.endTime === shift.endTime && current.address === shift.address) {
        return prev;
      }
      const next = prev.shifts.slice();
      next[index] = { ...current, ...shift, spotsLeft: current.spotsLeft };
      return { ...prev, shifts: next };
    });
  };

  const confirmShiftAgreement = (applicationId: string) => {
    const target = state.applications.find((a) => a.id === applicationId);
    setState((prev) => {
      const current = prev.applications.find((a) => a.id === applicationId);
      if (!current || current.status !== 'selected') return prev;
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId ? { ...a, status: 'confirmed' } : a
        ),
        shifts: current.spotHeld
          ? prev.shifts
          : prev.shifts.map((s) =>
              s.id === current.shiftId && s.spotsLeft > 0
                ? { ...s, spotsLeft: s.spotsLeft - 1 }
                : s
            ),
        companyApplicants: prev.companyApplicants.map((ca) =>
          ca.shiftId === current.shiftId && ca.isCurrentUser
            ? { ...ca, status: 'accepted' }
            : ca
        ),
      };
    });
    if (target?.status === 'selected') void pushApplication({ ...target, status: 'confirmed' }, null).then(noteSync);
  };

  const simulateClientSelected = (applicationId: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId && a.status === 'pending'
          ? { ...a, status: 'selected' }
          : a
      ),
    }));
  };

  const cancelApplication = (applicationId: string) => {
    const target = state.applications.find((a) => a.id === applicationId);
    setState((prev) => {
      const current = prev.applications.find((a) => a.id === applicationId);
      if (!current) return prev;
      const restoreSpot = current.status === 'confirmed';
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId ? { ...a, status: 'cancelled' } : a
        ),
        shifts: restoreSpot
          ? prev.shifts.map((s) =>
              s.id === current.shiftId ? { ...s, spotsLeft: s.spotsLeft + 1 } : s
            )
          : prev.shifts,
      };
    });
    if (target) void pushApplication({ ...target, status: 'cancelled' }, null).then(noteSync);
  };

  const demoApproveApplication = (applicationId: string) => {
    simulateClientSelected(applicationId);
  };

  const checkInShift = (applicationId: string) => {
    const current = state.applications.find((a) => a.id === applicationId && a.status === 'confirmed');
    if (!current) return;
    const nextApp = { ...current, status: 'checked_in' as const, checkedInAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === applicationId && a.status === 'confirmed' ? nextApp : a)),
    }));
    void pushApplication(nextApp, null).then(noteSync);
  };

  const checkOutShift = (
    applicationId: string,
    workedMinutes: number,
    breakMinutes: number,
    workerRating: number
  ) => {
    const safeRating = Math.min(5, Math.max(1, Math.round(workerRating)));
    const app = state.applications.find((a) => a.id === applicationId);
    const shift = app ? state.shifts.find((s) => s.id === app.shiftId) : undefined;
    if (!app || !shift) return;
    const billableHours = Math.max(0.25, workedMinutes / 60);
    const submitted = {
      ...app,
      status: 'submitted' as const,
      checkedOutAt: new Date().toISOString(),
      workedMinutes,
      breakMinutes,
      grossEarnings: Number((billableHours * shift.hourlyRate).toFixed(2)),
      travelCompensation: Number((shift.distanceKm * 2 * shift.travelAllowancePerKm).toFixed(2)),
      workerRating: safeRating,
    };
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === applicationId ? submitted : a)),
    }));
    void pushApplication(submitted, null).then(noteSync);
  };

  const rateShift = (applicationId: string, rating: number) => {
    const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
    const app = state.applications.find((item) => item.id === applicationId);
    if (!app) return;
    const next = { ...app, workerRating: safeRating };
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((item) => (item.id === applicationId ? { ...item, workerRating: safeRating } : item)),
    }));
    void pushApplication(next, null).then(noteSync);
  };

  const demoApproveHours = (applicationId: string) => {
    const current = state.applications.find((a) => a.id === applicationId && a.status === 'submitted');
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId && a.status === 'submitted'
          ? { ...a, status: 'approved' }
          : a
      ),
      profile: {
        ...prev.profile,
        completedShiftsCount: prev.profile.completedShiftsCount + 1,
      },
    }));
    if (current) void pushApplication({ ...current, status: 'approved' }, null).then(noteSync);
  };

  const requestDirectPay = (): PayoutRecord | null => {
    const viewer = state.sessionEmail || state.profile.email;
    const approvedApps = state.applications.filter((a) => a.status === 'approved' && workerSeesApplication(a, viewer));
    if (approvedApps.length === 0) return null;
    if (!isValidIban(state.profile.iban)) return null;

    const grossAmount = Number(
      approvedApps
        .reduce(
          (sum, app) =>
            sum + (app.grossEarnings ?? 0) + (app.travelCompensation ?? 0),
          0
        )
        .toFixed(2)
    );
    const netAmount = Number((grossAmount * 0.85).toFixed(2));

    // Instant pay is 90% of estimated net. The other 10% follows with payroll.
    const feeAmount = 0;
    const instantAmount = Number((netAmount * 0.9).toFixed(2));
    const remainingAmount = Number((netAmount - instantAmount).toFixed(2));
    const payoutId = `payout-${Date.now()}`;
    const createdPayout: PayoutRecord = {
      id: payoutId,
      createdAt: new Date().toISOString(),
      type: 'directpay',
      applicationIds: approvedApps.map((a) => a.id),
      grossAmount,
      feeAmount,
      netAmount: instantAmount,
      ibanMasked: maskIban(state.profile.iban),
      status: 'processing',
    };
    const remainingPayout: PayoutRecord = {
      id: `${payoutId}-rest`,
      createdAt: new Date().toISOString(),
      type: 'standard',
      applicationIds: approvedApps.map((a) => a.id),
      grossAmount,
      feeAmount: 0,
      netAmount: remainingAmount,
      ibanMasked: maskIban(state.profile.iban),
      status: 'processing',
    };

    const appIdsSet = new Set(approvedApps.map((a) => a.id));

    setState((prev) => ({
      ...prev,
      payouts: [createdPayout, remainingPayout, ...prev.payouts],
      applications: prev.applications.map((a) =>
        appIdsSet.has(a.id) ? { ...a, status: 'paid', payoutId } : a
      ),
    }));
    void pushPayout(createdPayout).then(noteSync);
    void pushPayout(remainingPayout).then(noteSync);
    approvedApps.forEach((app) => {
      void pushApplication({ ...app, status: 'paid', payoutId }, null).then(noteSync);
    });

    return createdPayout;
  };

  const confirmTransferReceived = (payoutId: string) => {
    setState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((item) => (item.id === payoutId ? { ...item, status: 'paid' as const } : item)),
    }));
    void pushPayoutPaid(payoutId).then(noteSync);
  };

  const publishCompanyShift = (draft: NewShiftDraft): Shift | null => {
    if (!meetsMinimumWage(draft.hourlyRate)) return null;
    const todayISO = toLocalISODate(new Date());
    const cleanTitle = draft.title.trim() || 'Warehouse Order Picker';
    const cleanSummary =
      draft.summary.trim() ||
      'Flexible shift posted on Extra Shift. The company hires and pays the worker directly.';
    const loc = {
      en: cleanTitle,
      nl: cleanTitle,
      ro: cleanTitle,
      hu: cleanTitle,
      pl: cleanTitle,
    };
    const locSum = {
      en: cleanSummary,
      nl: cleanSummary,
      ro: cleanSummary,
      hu: cleanSummary,
      pl: cleanSummary,
    };
    const defaultTasks = [
      'Complete shift tasks on schedule',
      'Check in and out in the Extra Shift app',
    ];
    const customReqs =
      draft.requirements.length > 0
        ? draft.requirements
        : ['S3 safety shoes or role-appropriate gear', 'Reliable punctuality'];

    const dutchReqLine = (lang: LanguageCode) => {
      const tr = getTranslations(lang);
      return draft.dutchRequired ? tr.discover.dutchRequired : tr.discover.noDutchRequired;
    };

    const createdShift: Shift = {
      id: `shift-comp-${Date.now()}`,
      companyName: state.companyProfile.companyName.replace(/\s*B\.V\.$/, ''),
      companyInitials: state.companyProfile.initials,
      companyColor: '#7C3AED',
      companyRating: state.companyProfile.rating,
      reviewCount: state.companyProfile.reviewCount,
      isCompanyOwned: true,
      photoKey: draft.photoKey ?? SECTOR_DEFAULT_PHOTO[draft.sector],
      customPhotoUri: draft.customPhotoUri ?? state.companyProfile.coverPhotoUri,
      dutchRequired: draft.dutchRequired,
      sector: draft.sector,
      workMode: draft.workMode,
      title: loc,
      summary: locSum,
      tasks: {
        en: defaultTasks,
        nl: defaultTasks,
        ro: defaultTasks,
        hu: defaultTasks,
        pl: defaultTasks,
      },
      requirements: {
        en: [dutchReqLine('en'), ...customReqs],
        nl: [dutchReqLine('nl'), ...customReqs],
        ro: [dutchReqLine('ro'), ...customReqs],
        hu: [dutchReqLine('hu'), ...customReqs],
        pl: [dutchReqLine('pl'), ...customReqs],
      },
      dressCode: {
        en: 'S3 safety shoes & neat work attire.',
        nl: 'S3 werkschoenen en nette werkkleding.',
        ro: 'Bocanci S3 și ținută de lucru.',
        hu: 'S3 munkacipő és kényelmes munkaruha.',
        pl: 'Buty S3 i wygodna odzież robocza.',
      },
      city: draft.city.trim() || state.companyProfile.city,
      address: draft.address.trim() || state.companyProfile.address,
      distanceKm: 3.5,
      dateISO: draft.dateISO,
      startTime: draft.startTime,
      endTime: draft.endTime,
      durationHours: draft.durationHours,
      breakMinutes: draft.breakMinutes,
      timeOfDay: draft.timeOfDay,
      hourlyRate: draft.hourlyRate,
      travelAllowancePerKm: 0.23,
      spotsTotal: draft.spotsTotal,
      spotsLeft: draft.spotsTotal,
      directPayEligible: draft.directPayEligible,
      instantConfirm: draft.instantConfirm,
      acceptedLanguages:
        draft.acceptedLanguages.length > 0 ? draft.acceptedLanguages : ['EN', 'NL'],
      urgent: Boolean(draft.urgent) && draft.dateISO === todayISO,
      ownerEmail: (state.sessionEmail || state.companyProfile.email || '').trim().toLowerCase() || undefined,
    };

    setState((prev) => ({
      ...prev,
      shifts: [createdShift, ...prev.shifts],
    }));
    void pushShift(createdShift).then(noteSync);
    void pushCompany(state.companyProfile).then(noteSync);

    return createdShift;
  };

  const raiseLivePay = (shiftId: string, nextRate: number): boolean => {
    const shift = state.shifts.find((item) => item.id === shiftId);
    if (!shift || !shift.urgent) return false;
    if (!meetsMinimumWage(nextRate)) return false;
    if (nextRate + 1e-9 < shift.hourlyRate) return false;
    const hourlyRate = Number(nextRate.toFixed(2));
    if (hourlyRate === shift.hourlyRate) return false;
    const updated = { ...shift, hourlyRate };
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.map((item) => (item.id === shiftId ? updated : item)),
    }));
    void pushShift(updated).then(noteSync);
    return true;
  };

  const setShiftUrgent = (shiftId: string, urgent: boolean) => {
    const todayISO = toLocalISODate(new Date());
    const current = state.shifts.find((shift) => shift.id === shiftId);
    if (!current) return;
    if (current.ownerEmail && current.ownerEmail.toLowerCase() !== state.sessionEmail.toLowerCase()) return;
    if (urgent && current.dateISO !== todayISO) return;
    const next = { ...current, urgent };
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.map((shift) => (shift.id === shiftId ? next : shift)),
    }));
    void pushShift(next).then(noteSync);
  };

  const settleApplicant = (applicantId: string, outcome: 'completed' | 'no_show') => {
    setState((prev) => {
      const target = prev.companyApplicants.find((item) => item.id === applicantId);
      if (!target) return prev;
      if (target.status !== 'accepted' && target.status !== 'checked_in' && target.status !== 'hours_approved') {
        return prev;
      }
      const status = outcome === 'completed' ? 'completed' : 'no_show';
      const applications = prev.applications.map((app) => {
        const match = target.applicationId
          ? app.id === target.applicationId
          : app.shiftId === target.shiftId && app.status !== 'cancelled';
        if (!match) return app;
        return { ...app, outcome, status: outcome === 'completed' ? ('approved' as const) : app.status };
      });
      return {
        ...prev,
        applications,
        companyApplicants: prev.companyApplicants.map((item) =>
          item.id === applicantId ? { ...item, status } : item
        ),
      };
    });
    const target = state.companyApplicants.find((item) => item.id === applicantId);
    if (target?.applicationId) {
      const application = state.applications.find((item) => item.id === target.applicationId);
      void pushApplicationStatus(target.applicationId, outcome === 'completed' ? 'completed' : 'no_show', {
        application: application
          ? { ...application, outcome, status: outcome === 'completed' ? 'approved' : application.status }
          : undefined,
        applicant: { ...target, status: outcome === 'completed' ? 'completed' : 'no_show' },
      }).then(noteSync);
    }
  };

  const reviewCompanyApplicant = (
    applicantId: string,
    decision: 'accepted' | 'declined'
  ) => {
    setState((prev) => {
      const target = prev.companyApplicants.find((a) => a.id === applicantId);
      if (!target || target.status !== 'pending') return prev;

      const holdSpot = decision === 'accepted' && (!target.isCurrentUser || Boolean(target.applicationId));
      const updatedShifts = holdSpot
        ? prev.shifts.map((s) =>
            s.id === target.shiftId && s.spotsLeft > 0
              ? { ...s, spotsLeft: s.spotsLeft - 1 }
              : s
          )
        : prev.shifts;

      const updatedApps = prev.applications.map((app) => {
        const match = target.applicationId
          ? app.id === target.applicationId
          : target.isCurrentUser && app.shiftId === target.shiftId && app.status === 'pending';
        if (!match) return app;
        return {
          ...app,
          status: decision === 'accepted' ? ('selected' as const) : ('cancelled' as const),
          outcome: decision === 'declined' ? ('rejected' as const) : undefined,
          spotHeld: decision === 'accepted' ? true : app.spotHeld,
        };
      });

      return {
        ...prev,
        shifts: updatedShifts,
        applications: updatedApps,
        companyApplicants: prev.companyApplicants.map((a) =>
          a.id === applicantId ? { ...a, status: decision } : a
        ),
      };
    });
    const target = state.companyApplicants.find((item) => item.id === applicantId);
    if (target?.applicationId) {
      const application = state.applications.find((item) => item.id === target.applicationId);
      const shift = state.shifts.find((item) => item.id === target.shiftId);
      if (decision === 'accepted' && shift && shift.spotsLeft > 0) {
        void pushShift({ ...shift, spotsLeft: shift.spotsLeft - 1 }).then(noteSync);
      }
      void pushApplicationStatus(target.applicationId, decision === 'accepted' ? 'accepted' : 'rejected', {
        application: application
          ? {
              ...application,
              status: decision === 'accepted' ? 'selected' : 'cancelled',
              outcome: decision === 'declined' ? 'rejected' : undefined,
              spotHeld: decision === 'accepted' ? true : application.spotHeld,
            }
          : undefined,
        applicant: { ...target, status: decision },
      }).then(noteSync);
    }
  };

  const approveCompanyTimesheet = (applicantId: string, companyRating: number) => {
    const safeRating = Math.min(5, Math.max(1, Math.round(companyRating)));
    const target = state.companyApplicants.find((a) => a.id === applicantId);
    const approved = target
      ? state.applications.find((app) => app.shiftId === target.shiftId && (app.status === 'submitted' || target.applicationId === app.id))
      : undefined;
    setState((prev) => {
      const current = prev.companyApplicants.find((a) => a.id === applicantId);
      if (!current || current.status !== 'hours_submitted') return prev;

      const addedHours = current.workedHours ?? 8;
      const workerCost = current.totalCost ?? addedHours * 21.5;
      const platformFee = Number((addedHours * brandConfig.platformFeePerHour).toFixed(2));
      const addedSpend = Number((workerCost + platformFee).toFixed(2));

      const updatedApps = prev.applications.map((app) =>
        app.shiftId === current.shiftId && (app.status === 'submitted' || current.applicationId === app.id)
          ? { ...app, status: 'approved' as const }
          : app
      );

      const updatedProfile = current.isCurrentUser
        ? {
            ...prev.profile,
            rating: Number(((prev.profile.rating * 4 + safeRating) / 5).toFixed(1)),
            completedShiftsCount: prev.profile.completedShiftsCount + 1,
          }
        : prev.profile;

      return {
        ...prev,
        profile: updatedProfile,
        applications: updatedApps,
        companyProfile: {
          ...prev.companyProfile,
          hoursFilled: Number((prev.companyProfile.hoursFilled + addedHours).toFixed(1)),
          monthlySpend: Number((prev.companyProfile.monthlySpend + addedSpend).toFixed(2)),
        },
        companyApplicants: prev.companyApplicants.map((a) =>
          a.id === applicantId
            ? { ...a, status: 'hours_approved', companyRating: safeRating }
            : a
        ),
      };
    });
    if (approved && target && target.status === 'hours_submitted') void pushApplication({ ...approved, status: 'approved' }, { ...target, status: 'hours_approved' }).then(noteSync);
  };

  const openOrCreateApplicantThread = (applicant: CompanyApplicant): string => {
    const threadId = `thread-applicant-${applicant.id}`;
    const existing = state.threads.find((th) => th.id === threadId);
    if (existing) return existing.id;

    setState((prev) => {
      if (prev.threads.some((th) => th.id === threadId)) return prev;
      return {
        ...prev,
        threads: [
          ...prev.threads,
          {
            id: threadId,
            title: applicant.flexerName,
            subtitle: {
              en: `${applicant.rating.toFixed(1)} ★ · ${applicant.completedShifts} shifts`,
              nl: `${applicant.rating.toFixed(1)} ★ · ${applicant.completedShifts} shifts`,
              ro: `${applicant.rating.toFixed(1)} ★ · ${applicant.completedShifts} ture`,
              hu: `${applicant.rating.toFixed(1)} ★ · ${applicant.completedShifts} műszak`,
              pl: `${applicant.rating.toFixed(1)} ★ · ${applicant.completedShifts} zmian`,
            },
            initials: applicant.flexerInitials,
            accentColor: applicant.avatarColor,
            shiftId: applicant.shiftId,
            unreadCount: 0,
            messages: [
              {
                id: `msg-app-${Date.now()}`,
                sender: 'counterparty',
                text: `Hi! I'm ${applicant.flexerName}. ${applicant.note}`,
                localizedText: applicant.localizedNote
                  ? {
                      en: `Hi! I'm ${applicant.flexerName}. ${applicant.localizedNote.en}`,
                      nl: `Hoi! Ik ben ${applicant.flexerName}. ${applicant.localizedNote.nl}`,
                      ro: `Salut! Sunt ${applicant.flexerName}. ${applicant.localizedNote.ro}`,
                      hu: `Szia! ${applicant.flexerName} vagyok. ${applicant.localizedNote.hu}`,
                      pl: `Cześć! Jestem ${applicant.flexerName}. ${applicant.localizedNote.pl}`,
                    }
                  : undefined,
                timestamp: new Date().toISOString(),
              },
            ],
          },
        ],
      };
    });
    return threadId;
  };

  const sendChatMessage = (threadId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const msgId = `msg-${Date.now()}`;
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              unreadCount: 0,
              messages: [
                ...thread.messages,
                { id: msgId, sender: 'worker', text: trimmed, timestamp: nowIso },
              ],
            }
          : thread
      ),
    }));

    const timer = setTimeout(() => {
      setState((prev) => {
        const currentT = getTranslations(prev.language);
        return {
          ...prev,
          threads: prev.threads.map((thread) => {
            if (thread.id !== threadId) return thread;
            const replyKey = thread.isSupport ? 'autoReplySupport' : 'autoReplyClient';
            const replyText = currentT.messages[replyKey];
            const localizedReply = {
              en: getTranslations('en').messages[replyKey],
              nl: getTranslations('nl').messages[replyKey],
              ro: getTranslations('ro').messages[replyKey],
              hu: getTranslations('hu').messages[replyKey],
              pl: getTranslations('pl').messages[replyKey],
            };
            return {
              ...thread,
              messages: [
                ...thread.messages,
                {
                  id: `msg-reply-${Date.now()}`,
                  sender: 'counterparty',
                  text: replyText,
                  localizedText: localizedReply,
                  timestamp: new Date().toISOString(),
                },
              ],
            };
          }),
        };
      });
    }, 650);

    autoReplyTimers.current.push(timer);
  };

  const markThreadRead = (threadId: string) => {
    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((tItem) =>
        tItem.id === threadId ? { ...tItem, unreadCount: 0 } : tItem
      ),
    }));
  };

  const openOrCreateShiftThread = (shift: Shift): string => {
    const existing = state.threads.find((th) => th.shiftId === shift.id);
    if (existing) return existing.id;

    const threadId = `thread-${shift.id}`;
    setState((prev) => {
      if (prev.threads.some((th) => th.id === threadId)) return prev;
      return {
        ...prev,
        threads: [
          ...prev.threads,
          {
            id: threadId,
            title: shift.companyName,
            subtitle: shift.title,
            initials: shift.companyInitials,
            accentColor: shift.companyColor,
            shiftId: shift.id,
            unreadCount: 0,
            messages: [
              {
                id: `msg-welcome-${Date.now()}`,
                sender: 'counterparty',
                text: `${shift.companyName}: ${shift.title.en} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                localizedText: {
                  en: `${shift.companyName}: ${shift.title.en} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                  nl: `${shift.companyName}: ${shift.title.nl} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                  ro: `${shift.companyName}: ${shift.title.ro} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                  hu: `${shift.companyName}: ${shift.title.hu} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                  pl: `${shift.companyName}: ${shift.title.pl} (${shift.city}, ${shift.startTime}–${shift.endTime}).`,
                },
                timestamp: new Date().toISOString(),
              },
            ],
          },
        ],
      };
    });
    return threadId;
  };

  const setFilters = (patch: Partial<ShiftFilters>) => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, ...patch },
    }));
  };

  const resetFilters = () => {
    setState((prev) => ({
      ...prev,
      filters: { ...DEFAULT_FILTERS, selectedDate: toLocalISODate(new Date()) },
    }));
  };

  const resetDemoData = () => {
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    setState(buildInitialState());
  };

  const t = useMemo(() => getTranslations(state.language), [state.language]);

  const value: AppContextValue = {
    hydrated,
    state,
    t,
    setLanguage,
    setActiveRole,
    completeOnboarding,
    applyE2eSession,
    updateProfile,
    updateCompanyProfile,
    updateCompanyCoverPhoto,
    registerWorkerAccount,
    signUpLocal,
    signInLocal,
    logout,
    toggleCertificate,
    toggleSpokenLanguage,
    raiseLivePay,
    setShiftUrgent,
    settleApplicant,
    refreshRemote,
    clearLandOnProfile: () => setState((prev) => (prev.landOnProfile ? { ...prev, landOnProfile: false } : prev)),
    syncError,
    clearSyncError: () => setSyncError(null),
    reportSyncError: (message: string) => setSyncError(message),
    toggleSaveShift,
    applyToShift,
    confirmShiftAgreement,
    simulateClientSelected,
    cancelApplication,
    demoApproveApplication,
    checkInShift,
    checkOutShift,
    rateShift,
    demoApproveHours,
    requestDirectPay,
    confirmTransferReceived,
    publishCompanyShift,
    reviewCompanyApplicant,
    approveCompanyTimesheet,
    openOrCreateApplicantThread,
    sendChatMessage,
    markThreadRead,
    openOrCreateShiftThread,
    joinShiftNow,
    submitVerification,
    ensureShift,
    setFilters,
    resetFilters,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
