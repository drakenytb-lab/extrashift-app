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

export async function pushCompany(profile: CompanyProfile): Promise<void> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return;
  await client.from('companies').upsert({
    id,
    name: profile.companyName,
    city: profile.city,
    address: profile.address,
    kvk_number: profile.kvkNumber || null,
    logo_url: profile.logoUri || null,
  });
  await client
    .from('profiles')
    .update({ city: profile.city, full_name: profile.companyName })
    .eq('id', id);
}

export async function pushShift(shift: Shift): Promise<void> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return;
  await client.from('shifts').upsert({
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
}

export async function pushApplication(
  application: ShiftApplication,
  applicant: CompanyApplicant | null
): Promise<void> {
  const client = supabase;
  const id = await userId();
  if (!client || !id) return;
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
  await client.from('applications').upsert({
    id: application.id,
    shift_id: application.shiftId,
    worker_id: id,
    status,
    payload: { application, applicant },
  });
}

export async function pushApplicationStatus(
  applicationId: string,
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'no_show' | 'cancelled',
  payload?: unknown
): Promise<void> {
  const client = supabase;
  if (!client) return;
  await client
    .from('applications')
    .update({ status, ...(payload ? { payload } : {}) })
    .eq('id', applicationId);
}

export async function pullMarketplace(): Promise<RemoteBundle | null> {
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
    if (payload?.application?.id) applications.push(payload.application);
    if (payload?.applicant?.id) applicants.push(payload.applicant);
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
): Promise<{ ok: true; needsEmailConfirm: boolean } | { ok: false; message: string }> {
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
    await client.from('companies').upsert({
      id: data.session.user.id,
      name: input.companyName || 'Company',
      city: input.city || '',
      address: input.city || '',
      kvk_number: input.kvkNumber || null,
    });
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
