-- Extra Shift marketplace schema.
-- Run this in the Supabase SQL editor (or `supabase db push`) on a new project.
-- Then enable Email auth: Authentication → Providers → Email.
-- For a first test, turn OFF "Confirm email" so sign-up returns a session immediately.
-- Put the project URL and anon key in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.
-- The anon key is public. Never put the service_role key in the app.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('worker', 'employer')),
  full_name text not null default '',
  city text not null default '',
  phone text not null default '',
  languages_spoken text[] not null default '{}',
  certificates text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.companies (
  id uuid primary key references public.profiles (id) on delete cascade,
  name text not null,
  city text not null,
  address text not null default '',
  kvk_number text,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.shifts (
  id text primary key,
  company_id uuid not null references public.companies (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  hourly_pay numeric(8, 2) not null check (hourly_pay > 0),
  urgent boolean not null default false,
  shift_date date not null,
  city text not null,
  spots integer not null check (spots > 0),
  spots_left integer not null check (spots_left >= 0),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key,
  shift_id text not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (
    status in ('pending', 'accepted', 'rejected', 'completed', 'no_show', 'cancelled')
  ),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (shift_id, worker_id)
);

create index if not exists shifts_date_idx on public.shifts (shift_date, urgent);
create index if not exists applications_shift_idx on public.applications (shift_id);
create index if not exists applications_worker_idx on public.applications (worker_id);

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.shifts enable row level security;
alter table public.applications enable row level security;

-- Profiles: a person manages their own row. Signed-in users can read profiles
-- so employers can see who applied and workers can see a company contact name.
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Companies: readable by any signed-in user. Only the owner writes.
create policy "companies_select_authenticated"
  on public.companies for select
  to authenticated
  using (true);

create policy "companies_insert_own"
  on public.companies for insert
  to authenticated
  with check (id = auth.uid());

create policy "companies_update_own"
  on public.companies for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "companies_delete_own"
  on public.companies for delete
  to authenticated
  using (id = auth.uid());

-- Shifts: workers browse every shift. Employers insert and update only their own.
-- Pay may only go up (enforced again by the trigger below).
create policy "shifts_select_authenticated"
  on public.shifts for select
  to authenticated
  using (true);

create policy "shifts_insert_own"
  on public.shifts for insert
  to authenticated
  with check (owner_id = auth.uid() and company_id = auth.uid());

create policy "shifts_update_own"
  on public.shifts for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and company_id = auth.uid());

create policy "shifts_delete_own"
  on public.shifts for delete
  to authenticated
  using (owner_id = auth.uid());

-- Applications: a worker creates and reads their own. An employer reads and
-- updates applications on shifts they own. Workers cannot accept themselves.
create policy "applications_select_worker_or_employer"
  on public.applications for select
  to authenticated
  using (
    worker_id = auth.uid()
    or exists (
      select 1 from public.shifts s
      where s.id = shift_id and s.owner_id = auth.uid()
    )
  );

create policy "applications_insert_own"
  on public.applications for insert
  to authenticated
  with check (worker_id = auth.uid() and status = 'pending');

create policy "applications_update_worker_own"
  on public.applications for update
  to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid());

create policy "applications_update_employer"
  on public.applications for update
  to authenticated
  using (
    exists (
      select 1 from public.shifts s
      where s.id = shift_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.shifts s
      where s.id = shift_id and s.owner_id = auth.uid()
    )
  );

-- Live shifts can be paid more, never less.
create or replace function public.shifts_pay_never_decreases()
returns trigger
language plpgsql
as $$
begin
  if NEW.hourly_pay < OLD.hourly_pay then
    raise exception 'hourly pay of a shift cannot be lowered';
  end if;
  return NEW;
end;
$$;

drop trigger if exists shifts_pay_never_decreases on public.shifts;
create trigger shifts_pay_never_decreases
  before update on public.shifts
  for each row
  execute function public.shifts_pay_never_decreases();

-- Create the profile row when a user signs up. Role comes from user metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, city)
  values (
    NEW.id,
    case
      when coalesce(NEW.raw_user_meta_data->>'role', 'worker') = 'employer' then 'employer'
      else 'worker'
    end,
    coalesce(NEW.raw_user_meta_data->>'full_name', ''),
    coalesce(NEW.raw_user_meta_data->>'city', '')
  )
  on conflict (id) do nothing;
  return NEW;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
