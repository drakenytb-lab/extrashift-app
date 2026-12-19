-- Live worker/employer test: verification, payouts, and richer application statuses.
-- Run in the Supabase SQL editor after the earlier migrations.

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own"
  on public.applications for insert
  to authenticated
  with check (worker_id = auth.uid() and status in ('pending', 'accepted'));

alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications
  add constraint applications_status_check
  check (status in (
    'pending', 'accepted', 'rejected', 'completed', 'no_show', 'cancelled',
    'checked_in', 'submitted', 'approved', 'paid'
  ));

create table if not exists public.verifications (
  worker_id uuid primary key references public.profiles (id) on delete cascade,
  status text not null check (status in ('pending', 'verified', 'rejected')),
  bsn_last4 text,
  right_to_work_nl boolean not null default false,
  id_photo_path text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  note text
);

create table if not exists public.payouts (
  id text primary key,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  application_ids text[] not null default '{}',
  gross_amount numeric(10, 2) not null,
  net_amount numeric(10, 2) not null,
  iban_masked text not null default '',
  status text not null check (status in ('processing', 'pending', 'paid')),
  created_at timestamptz not null default now()
);

alter table public.verifications enable row level security;
alter table public.payouts enable row level security;

drop policy if exists "verifications_select_own" on public.verifications;
create policy "verifications_select_own"
  on public.verifications for select
  to authenticated
  using (worker_id = auth.uid());

drop policy if exists "verifications_insert_own" on public.verifications;
create policy "verifications_insert_own"
  on public.verifications for insert
  to authenticated
  with check (worker_id = auth.uid() and status = 'pending');

drop policy if exists "verifications_update_own_pending" on public.verifications;
create policy "verifications_update_own_pending"
  on public.verifications for update
  to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid() and status = 'pending');

drop policy if exists "payouts_select_own" on public.payouts;
create policy "payouts_select_own"
  on public.payouts for select
  to authenticated
  using (worker_id = auth.uid());

drop policy if exists "payouts_insert_own" on public.payouts;
create policy "payouts_insert_own"
  on public.payouts for insert
  to authenticated
  with check (worker_id = auth.uid() and status in ('processing', 'pending'));

grant select, insert, update, delete on table public.verifications to authenticated;
grant select, insert, update, delete on table public.payouts to authenticated;
grant all on table public.verifications to service_role;
grant all on table public.payouts to service_role;

notify pgrst, 'reload schema';

-- Live test approval examples (run as the project owner in the SQL editor):
-- update public.verifications set status = 'verified', reviewed_at = now() where worker_id = '<worker-uuid>';
-- update public.applications set status = 'approved' where id = '<application-id>';
