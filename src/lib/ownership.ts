import { TEST_COMPANY_ACCOUNTS } from '../data/testAccounts';
import type { AppState, Shift, ShiftApplication } from '../types';

const LEGACY_WORKER_EMAILS = new Set([
  'alex.vandijk@example.nl',
  'marc@demo.extrashift.app',
  'ana@demo.extrashift.app',
]);

export function isCustomCompanySession(state: Pick<AppState, 'sessionEmail' | 'localAccounts'>): boolean {
  const email = state.sessionEmail.trim().toLowerCase();
  if (!email) return false;
  const knownDemo = TEST_COMPANY_ACCOUNTS.some((account) => account.email === email);
  if (knownDemo) return false;
  return (state.localAccounts ?? []).some(
    (account) => account.email === email && account.role === 'company'
  );
}

/** Seed listings without an owner stay visible to the built-in demo companies. */
export function companyOwnsShift(shift: Shift, state: Pick<AppState, 'sessionEmail' | 'localAccounts'>): boolean {
  if (!shift.isCompanyOwned) return false;
  const email = state.sessionEmail.trim().toLowerCase();
  if (shift.ownerEmail) return shift.ownerEmail.toLowerCase() === email;
  const builtInDemo =
    !email || TEST_COMPANY_ACCOUNTS.some((account) => account.email === email);
  return builtInDemo && !isCustomCompanySession(state);
}

/** A live listing is an urgent shift dated today. The LIVE tab shows only these. */
export function isLiveListing(shift: Shift, todayISO: string): boolean {
  return Boolean(shift.urgent) && shift.dateISO === todayISO && shift.spotsLeft > 0;
}

/** Pending posts stay off public boards. Older rows have no status and stay visible. */
export function isPublicListing(shift: Shift): boolean {
  return shift.listingStatus !== 'pending';
}

/** On the live backend, hide the unlabeled local sample catalogue. */
export function shiftsForWorkerBrowse(shifts: Shift[], demoMode: boolean): Shift[] {
  const visible = shifts.filter(isPublicListing);
  if (demoMode) return visible;
  return visible.filter((shift) => Boolean(shift.ownerEmail));
}

export function workerSeesApplication(app: ShiftApplication, sessionEmail: string): boolean {
  const email = sessionEmail.trim().toLowerCase();
  if (app.workerEmail) return app.workerEmail.toLowerCase() === email;
  if (!email) return true;
  return LEGACY_WORKER_EMAILS.has(email);
}
