import { createClient } from '@supabase/supabase-js';

const url = 'https://jzmykfzmsispzndrqxhr.supabase.co';
const key =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp6bXlrZnptc2lzcHpuZHJxeGhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTM4MzEsImV4cCI6MjExMjQ4OTgzMX0.PJZbLAdlCNsW9vGcvrTqAWReNmImwq1syNrSA39vMG4';

const employerEmail = 'employer.test+1@extrashifts.nl';
const workerEmail = 'worker.test+1@extrashifts.nl';
const password = 'Testpass123!';

function log(step, result) {
  const error = result?.error;
  console.log(
    step,
    error ? `FAIL ${error.message} ${error.code || ''} ${error.details || ''}` : 'OK',
    result?.data && !error ? JSON.stringify(result.data).slice(0, 240) : ''
  );
  return !error;
}

const employer = createClient(url, key, { auth: { persistSession: false } });
const worker = createClient(url, key, { auth: { persistSession: false } });

async function ensureUser(client, email, role, extra) {
  let sign = await client.auth.signInWithPassword({ email, password });
  if (sign.error) {
    sign = await client.auth.signUp({
      email,
      password,
      options: { data: { role, full_name: extra.full_name, city: extra.city || 'Rotterdam' } },
    });
  }
  log(`${role} auth`, sign);
  if (!sign.data.session) {
    console.log('NO SESSION', sign.data.user?.id, sign.data.user?.email);
    return null;
  }
  return sign.data.session.user;
}

const today = new Date();
const date = today.toISOString().slice(0, 10);
const shiftId = `shift-smoke-${Date.now()}`;
const appId = `app-smoke-${Date.now()}`;

const boss = await ensureUser(employer, employerEmail, 'employer', {
  full_name: 'Test Kitchen',
  city: 'Rotterdam',
});
if (!boss) process.exit(1);

log(
  'company upsert',
  await employer.from('companies').upsert({
    id: boss.id,
    name: 'Test Kitchen',
    city: 'Rotterdam',
    address: 'Witte de Withstraat 1',
    kvk_number: '12345678',
  })
);

const shiftPayload = {
  id: shiftId,
  companyName: 'Test Kitchen',
  companyInitials: 'TK',
  companyColor: '#7C3AED',
  companyRating: 0,
  reviewCount: 0,
  isCompanyOwned: true,
  ownerEmail: employerEmail,
  photoKey: 'hospitality_kitchen',
  dutchRequired: false,
  sector: 'hospitality',
  workMode: 'flex',
  title: { en: 'Kitchen service', nl: 'Keukenservice', ro: 'Kitchen', hu: 'Kitchen', pl: 'Kitchen' },
  summary: { en: 'Test shift', nl: 'Test', ro: 'Test', hu: 'Test', pl: 'Test' },
  tasks: { en: ['Work'], nl: ['Werk'], ro: ['Work'], hu: ['Work'], pl: ['Work'] },
  requirements: { en: ['Closed shoes'], nl: ['Dichte schoenen'], ro: ['Shoes'], hu: ['Shoes'], pl: ['Shoes'] },
  dressCode: { en: 'Closed shoes', nl: 'Dichte schoenen', ro: 'Shoes', hu: 'Shoes', pl: 'Shoes' },
  city: 'Rotterdam',
  address: 'Witte de Withstraat 1',
  distanceKm: 2,
  dateISO: date,
  startTime: '18:00',
  endTime: '23:00',
  durationHours: 5,
  breakMinutes: 0,
  timeOfDay: 'evening',
  hourlyRate: 16,
  travelAllowancePerKm: 0,
  spotsTotal: 2,
  spotsLeft: 2,
  directPayEligible: true,
  instantConfirm: false,
  acceptedLanguages: ['EN', 'NL'],
  urgent: true,
};

log(
  'insert live shift',
  await employer.from('shifts').insert({
    id: shiftId,
    company_id: boss.id,
    owner_id: boss.id,
    hourly_pay: 16,
    urgent: true,
    shift_date: date,
    city: 'Rotterdam',
    spots: 2,
    spots_left: 2,
    payload: shiftPayload,
  })
);

log(
  'raise pay',
  await employer.from('shifts').update({ hourly_pay: 18, payload: { ...shiftPayload, hourlyRate: 18 } }).eq('id', shiftId)
);

log(
  'lower pay (should fail)',
  await employer.from('shifts').update({ hourly_pay: 16 }).eq('id', shiftId)
);

const flexer = await ensureUser(worker, workerEmail, 'worker', {
  full_name: 'Test Worker',
  city: 'Rotterdam',
});
if (!flexer) process.exit(1);

log(
  'worker reads shifts',
  await worker.from('shifts').select('id, hourly_pay, urgent, city').eq('id', shiftId)
);

const application = {
  id: appId,
  shiftId,
  status: 'pending',
  appliedAt: new Date().toISOString(),
  workerEmail,
  note: 'Applied via Extra Shift.',
};
const applicant = {
  id: `ca-${appId}`,
  shiftId,
  applicationId: appId,
  flexerName: 'Test Worker',
  flexerInitials: 'TW',
  avatarColor: '#7C3AED',
  rating: 0,
  reliabilityScore: 100,
  completedShifts: 0,
  languages: ['English'],
  certificates: ['VCA'],
  note: 'Applied via Extra Shift.',
  status: 'pending',
  appliedAt: application.appliedAt,
  workerEmail,
};

log(
  'worker apply',
  await worker.from('applications').insert({
    id: appId,
    shift_id: shiftId,
    worker_id: flexer.id,
    status: 'pending',
    payload: { application, applicant },
  })
);

log(
  'employer sees application',
  await employer.from('applications').select('id, status, payload').eq('id', appId)
);

log(
  'employer accept',
  await employer
    .from('applications')
    .update({
      status: 'accepted',
      payload: { application: { ...application, status: 'selected' }, applicant: { ...applicant, status: 'accepted' } },
    })
    .eq('id', appId)
);

log(
  'employer complete',
  await employer
    .from('applications')
    .update({
      status: 'completed',
      payload: {
        application: { ...application, status: 'approved', outcome: 'completed' },
        applicant: { ...applicant, status: 'completed' },
      },
    })
    .eq('id', appId)
);

log('worker sees final', await worker.from('applications').select('status').eq('id', appId));
