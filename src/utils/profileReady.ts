import type { WorkerProfile } from '../types';

function digits(value: string): string {
  return value.replace(/\D/g, '');
}

/** True once the worker has given the details required to apply for a shift. */
export function workerCanApply(profile: WorkerProfile): boolean {
  return (
    profile.fullName.trim().length >= 2 &&
    digits(profile.phone).length >= 8 &&
    profile.iban.replace(/\s/g, '').length >= 8 &&
    workerIsVerified(profile)
  );
}

/** Identity verification required before booking a real shift. */
export function workerIsVerified(profile: WorkerProfile): boolean {
  if (profile.verificationStatus === 'verified' || profile.verificationStatus === 'approved') return true;
  if (
    profile.verificationStatus === 'pending' ||
    profile.verificationStatus === 'in_progress' ||
    profile.verificationStatus === 'submitted' ||
    profile.verificationStatus === 'rejected'
  ) return false;
  return Boolean(profile.idVerified && profile.bsnLast4 && profile.rightToWorkNl);
}

export function workerVerificationPending(profile: WorkerProfile): boolean {
  return profile.verificationStatus === 'pending' || profile.verificationStatus === 'in_progress' || profile.verificationStatus === 'submitted';
}

export function last4(value: string): string {
  const clean = value.replace(/\s/g, '');
  if (clean.length <= 4) return clean;
  return clean.slice(-4);
}
