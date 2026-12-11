-- New shifts stay hidden until an admin sets status to approved.
-- Rows that already exist stay public.
-- Run this in the Supabase SQL editor.

alter table public.shifts
  add column if not exists status text;

update public.shifts
set status = 'approved'
where status is null;

alter table public.shifts
  alter column status set default 'pending';

alter table public.shifts
  drop constraint if exists shifts_status_check;

alter table public.shifts
  add constraint shifts_status_check
  check (status in ('pending', 'approved'));

alter table public.shifts
  alter column status set not null;

drop policy if exists "shifts_select_authenticated" on public.shifts;

create policy "shifts_select_authenticated"
  on public.shifts for select
  to authenticated
  using (status = 'approved' or owner_id = auth.uid());

notify pgrst, 'reload schema';
