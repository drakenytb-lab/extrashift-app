import type { CompanyApplicant, CompanyProfile, PayoutRecord, Shift, ShiftApplication, WorkerProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

export interface RemoteBundle {
  shifts: Shift[];
  applications: ShiftApplication[];
  applicants: CompanyApplicant[];
  company: Partial<CompanyProfile> | null;
  payouts: PayoutRecord[];
  verification: Partial<WorkerProfile> | null;
  workerProfile?: Partial<WorkerProfile> | null;
}

async function userId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

function errorText(error: { message: string } | null): string | null {
  return error ? error.message : null;
}

export async function pushCompany(profile: CompanyProfile): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const company = await client.from('companies').upsert({
    id,
    name: profile.companyName,
    city: profile.city,
    address: profile.address,
    kvk_number: profile.kvkNumber || null,
    logo_url: profile.logoUri || null,
  });
  if (company.error) return company.error.message;
  const profileUpdate = await client
    .from('profiles')
    .update({ city: profile.city, full_name: profile.companyName })
    .eq('id', id);
  return errorText(profileUpdate.error);
}

export async function pushShift(shift: Shift): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const result = await client.from('shifts').upsert({
    id: shift.id,
    company_id: id,
    owner_id: id,
    hourly_pay: shift.hourlyRate,
    urgent: Boolean(shift.urgent),
    shift_date: shift.dateISO,
    city: shift.city,
    spots: shift.spotsTotal,
    spots_left: shift.spotsLeft,
    payload: shift,
  });
  return errorText(result.error);
}

export async function pushApplication(
  application: ShiftApplication,
  applicant: CompanyApplicant | null
): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const status =
    application.outcome === 'rejected'
      ? 'rejected'
      : application.outcome === 'no_show'
        ? 'no_show'
        : application.status === 'cancelled'
          ? 'cancelled'
          : application.status === 'paid'
            ? 'paid'
            : application.status === 'approved'
              ? 'approved'
              : application.status === 'submitted'
                ? 'submitted'
                : application.status === 'checked_in'
                  ? 'checked_in'
                  : application.status === 'selected' || application.status === 'confirmed'
                    ? 'accepted'
                    : 'pending';
  const existing = await client.from('applications').select('id, worker_id').eq('id', application.id).maybeSingle();
  if (existing.error) return existing.error.message;
  if (existing.data) {
    const result = await client
      .from('applications')
      .update({ status, payload: { application, applicant } })
      .eq('id', application.id);
    return errorText(result.error);
  }
  const prior = await client
    .from('applications')
    .select('id')
    .eq('shift_id', application.shiftId)
    .eq('worker_id', id)
    .maybeSingle();
  if (prior.error) return prior.error.message;
  if (prior.data?.id) {
    const result = await client
      .from('applications')
      .update({ status, payload: { application, applicant } })
      .eq('id', prior.data.id);
    return errorText(result.error);
  }
  const result = await client.from('applications').insert({
    id: application.id,
    shift_id: application.shiftId,
    worker_id: id,
    status,
    payload: { application, applicant },
  });
  return errorText(result.error);
}

export async function pushApplicationStatus(
  applicationId: string,
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'no_show' | 'cancelled' | 'checked_in' | 'submitted' | 'approved' | 'paid',
  payload?: { application?: ShiftApplication; applicant?: CompanyApplicant }
): Promise<string | null> {
  const client = supabase;
  if (!client) return null;
  const result = await client
    .from('applications')
    .update({ status, ...(payload ? { payload } : {}) })
    .eq('id', applicationId);
  return errorText(result.error);
}

export async function pullMarketplace(): Promise<RemoteBundle | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;

  const [shiftsResult, appsResult, companyResult, payoutsResult, verificationResult, profileResult] = await Promise.all([
    client.from('shifts').select('payload, hourly_pay, urgent, spots_left'),
    client.from('applications').select('payload, status, worker_id, shift_id, id'),
    client.from('companies').select('*').eq('id', id).maybeSingle(),
    client.from('payouts').select('*').eq('worker_id', id),
    client.from('verifications').select('*').eq('worker_id', id).maybeSingle(),
    client.from('profiles').select('verified, iban, full_name, phone, city').eq('id', id).maybeSingle(),
  ]);
  const queryError = shiftsResult.error || appsResult.error || companyResult.error || payoutsResult.error || verificationResult.error || profileResult.error;
  if (queryError) throw new Error(queryError.message);
  const shiftRows = shiftsResult.data;
  const appRows = appsResult.data;
  const companyRow = companyResult.data;
  const payoutRows = payoutsResult.data;
  const verificationRow = verificationResult.data;
  const profileRow = profileResult.data;

  const shifts: Shift[] = [];
  for (const row of shiftRows ?? []) {
    const payload = row.payload as Shift | null;
    if (!payload || typeof payload !== 'object' || !payload.id) continue;
    shifts.push({
      ...payload,
      hourlyRate: Number(row.hourly_pay ?? payload.hourlyRate),
      urgent: Boolean(row.urgent),
      spotsLeft: Number(row.spots_left ?? payload.spotsLeft),
      isCompanyOwned: true,
      ownerEmail: payload.ownerEmail || 'supabase',
    });
  }

  const applications: ShiftApplication[] = [];
  const applicants: CompanyApplicant[] = [];
  for (const row of appRows ?? []) {
    const payload = row.payload as { application?: ShiftApplication; applicant?: CompanyApplicant } | null;
    const rowStatus = String(row.status || 'pending');
    let application = payload?.application?.id ? { ...payload.application } : null;
    let applicant = payload?.applicant?.id ? { ...payload.applicant } : null;
    if (!application && row.id && row.shift_id) {
      application = {
        id: String(row.id),
        shiftId: String(row.shift_id),
        status: 'pending',
        appliedAt: new Date().toISOString(),
      };
    }
    if (application) {
      const payloadStatus = payload?.application?.status;
      if (payloadStatus) application = { ...application, status: payloadStatus };
      if (rowStatus === 'accepted' && (!payloadStatus || payloadStatus === 'pending' || payloadStatus === 'selected')) {
        application = { ...application, status: 'confirmed', spotHeld: true };
      } else if (rowStatus === 'rejected' || rowStatus === 'cancelled') {
        application = { ...application, status: 'cancelled', outcome: 'rejected' };
      } else if (rowStatus === 'completed' || rowStatus === 'approved') {
        application = { ...application, status: 'approved', outcome: 'completed' };
      } else if (rowStatus === 'paid') {
        application = { ...application, status: 'paid' };
      } else if (rowStatus === 'checked_in' || rowStatus === 'submitted') {
        application = { ...application, status: rowStatus };
      } else if (rowStatus === 'no_show') {
        application = { ...application, outcome: 'no_show' };
      }
      applications.push(application);
    }
    if (!applicant && application) {
      applicant = {
        id: `ca-${application.id}`,
        shiftId: application.shiftId,
        applicationId: application.id,
        flexerName: application.workerEmail || 'Worker',
        flexerInitials: 'WK',
        avatarColor: '#111114',
        rating: 0,
        reliabilityScore: 100,
        completedShifts: 0,
        languages: [],
        certificates: [],
        note: application.note || 'Applied via Extra Shift.',
        status: 'pending',
        appliedAt: application.appliedAt,
        workerEmail: application.workerEmail,
      };
    }
    if (applicant) {
      if (rowStatus === 'accepted') applicant = { ...applicant, status: 'accepted' };
      else if (rowStatus === 'rejected' || rowStatus === 'cancelled') applicant = { ...applicant, status: 'declined' };
      else if (rowStatus === 'completed') applicant = { ...applicant, status: 'completed' };
      else if (rowStatus === 'no_show') applicant = { ...applicant, status: 'no_show' };
      applicants.push(applicant);
    }
  }

  const company: Partial<CompanyProfile> | null = companyRow
    ? {
        companyName: companyRow.name,
        city: companyRow.city,
        address: companyRow.address ?? '',
        kvkNumber: companyRow.kvk_number ?? '',
        logoUri: companyRow.logo_url ?? undefined,
      }
    : null;

  const payouts: PayoutRecord[] = (payoutRows ?? []).map((row) => ({
    id: String(row.id),
    createdAt: String(row.created_at || new Date().toISOString()),
    type: row.type === 'standard' ? 'standard' : 'directpay',
    applicationIds: Array.isArray(row.application_ids) ? row.application_ids.map(String) : [],
    grossAmount: Number(row.gross_amount ?? 0),
    feeAmount: 0,
    netAmount: Number(row.net_amount ?? 0),
    ibanMasked: String(row.iban_masked || ''),
    status: row.status === 'paid' ? 'paid' : 'processing',
  }));

  const verification: Partial<WorkerProfile> | null = verificationRow
    ? {
        verificationStatus: ['verified', 'approved', 'rejected', 'pending', 'in_progress', 'submitted'].includes(verificationRow.status)
          ? verificationRow.status
          : 'pending',
        idVerified: verificationRow.status === 'verified' || verificationRow.status === 'approved' || Boolean(profileRow?.verified),
        bsnLast4: verificationRow.bsn_last4 ?? undefined,
        rightToWorkNl: Boolean(verificationRow.right_to_work_nl),
        idPhotoUri: verificationRow.id_photo_path ?? undefined,
        personaInquiryId: verificationRow.persona_inquiry_id ?? undefined,
        personaStatus: verificationRow.persona_status ?? undefined,
        verificationNote: verificationRow.note ?? undefined,
      }
    : profileRow?.verified
      ? { verificationStatus: 'verified' as const, idVerified: true }
      : null;

  const workerProfile: Partial<WorkerProfile> | null = profileRow
    ? {
        ...(profileRow.full_name ? { fullName: String(profileRow.full_name) } : {}),
        ...(profileRow.phone ? { phone: String(profileRow.phone) } : {}),
        ...(profileRow.city ? { city: String(profileRow.city) } : {}),
        ...(profileRow.iban ? { iban: String(profileRow.iban) } : {}),
      }
    : null;

  return { shifts, applications, applicants, company, payouts, verification, workerProfile };
}

export async function fetchWorkerProfile(): Promise<Partial<WorkerProfile> | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const { data, error } = await client.from('profiles').select('full_name, phone, city, iban, verified').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    fullName: data.full_name ? String(data.full_name) : '',
    phone: data.phone ? String(data.phone) : '',
    city: data.city ? String(data.city) : '',
    iban: data.iban ? String(data.iban) : '',
    idVerified: Boolean(data.verified),
  };
}

async function uploadVerificationPhoto(userIdValue: string, uri: string): Promise<string | null> {
  const client = supabase;
  if (!client || !uri) return null;
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const path = `${userIdValue}/id-${Date.now()}.jpg`;
    const uploaded = await client.storage.from('verification-docs').upload(path, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: true,
    });
    if (uploaded.error) return null;
    return path;
  } catch {
    return null;
  }
}

export async function currentUserId(): Promise<string | null> {
  return userId();
}

export async function pushVerification(input: {
  bsnLast4: string;
  rightToWorkNl: boolean;
  idPhotoUri?: string;
  personaInquiryId?: string;
  personaStatus?: string;
  status?: 'pending' | 'approved' | 'verified' | 'rejected';
}): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return 'Sign in to submit verification.';
  const storedPath = input.idPhotoUri ? await uploadVerificationPhoto(id, input.idPhotoUri) : null;
  const result = await client.from('verifications').upsert({
    worker_id: id,
    status: input.status === 'rejected' ? 'rejected' : 'pending',
    bsn_last4: input.bsnLast4,
    right_to_work_nl: input.rightToWorkNl,
    id_photo_path: storedPath || input.idPhotoUri || null,
    persona_inquiry_id: input.personaInquiryId || null,
    persona_status: input.personaStatus || null,
    provider: 'persona',
    submitted_at: new Date().toISOString(),
  });
  if (result.error) {
    return result.error.message || 'Supabase rejected the verification.';
  }
  return null;
}

export async function confirmPayoutReceived(payoutId: string): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  return 'Payout receipt is confirmed by Extra Shift, not by the worker.';
}

export async function pushPayout(payout: PayoutRecord): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const row = {
    id: payout.id,
    worker_id: id,
    application_ids: payout.applicationIds,
    gross_amount: payout.grossAmount,
    net_amount: payout.netAmount,
    iban_masked: payout.ibanMasked,
    status: payout.status === 'paid' ? 'paid' : 'processing',
    created_at: payout.createdAt,
    type: payout.type,
  };
  const result = await client.from('payouts').upsert(row);
  if (result.error && /type/i.test(result.error.message)) {
    const { type: _type, ...withoutType } = row;
    const retry = await client.from('payouts').upsert(withoutType);
    return errorText(retry.error);
  }
  return errorText(result.error);
}

export async function pushWorkerProfile(profile: WorkerProfile): Promise<string | null> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const current = await client.from('profiles').select('role').eq('id', id).maybeSingle();
  if (current.error) return current.error.message;
  if (current.data?.role === 'employer') return null;
  const result = await client.from('profiles').upsert({
    id,
    role: current.data?.role === 'employer' ? 'employer' : 'worker',
    full_name: profile.fullName,
    city: profile.city,
    phone: profile.phone,
    iban: profile.iban || null,
    certificates: profile.certificates ?? [],
    languages_spoken: profile.languagesSpoken ?? [],
  });
  return errorText(result.error);
}

export interface RemoteAuthInput {
  email: string;
  password: string;
  role: 'worker' | 'employer';
  fullName?: string;
  companyName?: string;
  city?: string;
  kvkNumber?: string;
}

export async function remoteSignUp(
  input: RemoteAuthInput
): Promise<{ ok: true; needsEmailConfirm: boolean; warning?: string } | { ok: false; message: string }> {
  const client = supabase;
  if (!client) return { ok: false, message: 'Supabase is not configured.' };
  const { data, error } = await client.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        role: input.role,
        full_name: input.fullName || input.companyName || '',
        city: input.city || '',
      },
    },
  });
  if (error) return { ok: false, message: error.message };
  if (input.role === 'employer' && data.session) {
    const company = await client.from('companies').upsert({
      id: data.session.user.id,
      name: input.companyName || 'Company',
      city: input.city || '',
      address: input.city || '',
      kvk_number: input.kvkNumber || null,
    });
    if (company.error) {
      return { ok: true, needsEmailConfirm: !data.session, warning: company.error.message };
    }
  }
  return { ok: true, needsEmailConfirm: !data.session };
}

export async function remoteSignIn(
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = supabase;
  if (!client) return { ok: false, message: 'Supabase is not configured.' };
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
