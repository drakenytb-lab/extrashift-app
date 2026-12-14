import { isPreLaunch } from '../config/preLaunch';
import type { CompanyApplicant, CompanyProfile, Shift, ShiftApplication } from '../types';
import { supabase } from '../lib/supabaseClient';

export interface RemoteBundle {
  shifts: Shift[];
  applications: ShiftApplication[];
  applicants: CompanyApplicant[];
  company: Partial<CompanyProfile> | null;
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
  if (isPreLaunch) return null;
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
  if (isPreLaunch) return null;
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
  if (isPreLaunch) return null;
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;
  const status =
    application.outcome === 'rejected'
      ? 'rejected'
      : application.outcome === 'completed'
        ? 'completed'
        : application.outcome === 'no_show'
          ? 'no_show'
          : application.status === 'cancelled'
            ? 'cancelled'
            : application.status === 'selected' || application.status === 'confirmed'
              ? 'accepted'
              : 'pending';
  const result = await client.from('applications').upsert({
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
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'no_show' | 'cancelled',
  payload?: { application?: ShiftApplication; applicant?: CompanyApplicant }
): Promise<string | null> {
  if (isPreLaunch) return null;
  const client = supabase;
  if (!client) return null;
  const result = await client
    .from('applications')
    .update({ status, ...(payload ? { payload } : {}) })
    .eq('id', applicationId);
  return errorText(result.error);
}

export async function pullMarketplace(): Promise<RemoteBundle | null> {
  if (isPreLaunch) return null;
  const client = supabase;
  const id = await userId();
  if (!client || !id) return null;

  const [{ data: shiftRows }, { data: appRows }, { data: companyRow }] = await Promise.all([
    client.from('shifts').select('payload, hourly_pay, urgent, spots_left'),
    client.from('applications').select('payload, status, worker_id, shift_id, id'),
    client.from('companies').select('*').eq('id', id).maybeSingle(),
  ]);

  const shifts: Shift[] = [];
  for (const row of shiftRows ?? []) {
    const payload = row.payload as Shift | null;
    if (!payload || typeof payload !== 'object' || !payload.id) continue;
    shifts.push({
      ...payload,
      hourlyRate: Number(row.hourly_pay ?? payload.hourlyRate),
      urgent: Boolean(row.urgent),
      spotsLeft: Number(row.spots_left ?? payload.spotsLeft),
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
      if (rowStatus === 'accepted') application = { ...application, status: 'selected', spotHeld: true };
      else if (rowStatus === 'rejected' || rowStatus === 'cancelled') {
        application = { ...application, status: 'cancelled', outcome: 'rejected' };
      } else if (rowStatus === 'completed') {
        application = { ...application, status: 'approved', outcome: 'completed' };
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

  return { shifts, applications, applicants, company };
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
  if (isPreLaunch) return { ok: false, message: 'Sign-up is closed during the preview.' };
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
  if (isPreLaunch) return { ok: false, message: 'Live sign-in is closed during the preview.' };
  const client = supabase;
  if (!client) return { ok: false, message: 'Supabase is not configured.' };
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
