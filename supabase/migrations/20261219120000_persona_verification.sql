-- Persona KYC fields. Safe to run after the earlier verification migrations.

alter table public.verifications add column if not exists persona_inquiry_id text;
alter table public.verifications add column if not exists persona_status text;
alter table public.verifications add column if not exists provider text default 'persona';

alter table public.verifications drop constraint if exists verifications_status_check;
alter table public.verifications
  add constraint verifications_status_check
  check (status in ('pending', 'in_progress', 'submitted', 'approved', 'verified', 'rejected'));

alter table public.profiles add column if not exists verified boolean not null default false;

notify pgrst, 'reload schema';
