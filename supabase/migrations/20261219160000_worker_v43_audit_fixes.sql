-- worker-v43: booking lifecycle, verification hardening, and private profile fields.
-- Safe to run after 20261219140000_worker_v40_fixes.sql.

-- Applications: workers insert their own pending/accepted row, then update that row.
-- Employers update applications on shifts they own. Updates must not rewrite worker_id.
drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own"
  on public.applications for insert
  to authenticated
  with check (worker_id = auth.uid() and status in ('pending', 'accepted'));

drop policy if exists "applications_update_worker_own" on public.applications;
create policy "applications_update_worker_own"
  on public.applications for update
  to authenticated
  using (worker_id = auth.uid())
  with check (
    worker_id = auth.uid()
    and status in ('pending', 'accepted', 'checked_in', 'submitted', 'cancelled')
  );

drop policy if exists "applications_update_employer" on public.applications;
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

-- Profiles: a signed-in user reads only their own row, including IBAN and phone.
drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create or replace function public.protect_profile_verified()
returns trigger
language plpgsql
as $$
begin
  if new.verified is true and coalesce(old.verified, false) is not true and auth.role() <> 'service_role' then
    raise exception 'profiles.verified can only be set by a reviewer';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_verified on public.profiles;
create trigger protect_profile_verified
  before update on public.profiles
  for each row
  execute function public.protect_profile_verified();

-- Workers may submit verification, but cannot approve themselves.
drop policy if exists "verifications_insert_own" on public.verifications;
create policy "verifications_insert_own"
  on public.verifications for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and status in ('pending', 'in_progress', 'submitted', 'rejected')
  );

drop policy if exists "verifications_update_own" on public.verifications;
drop policy if exists "verifications_update_own_pending" on public.verifications;
create policy "verifications_update_own"
  on public.verifications for update
  to authenticated
  using (worker_id = auth.uid())
  with check (
    worker_id = auth.uid()
    and status in ('pending', 'in_progress', 'submitted', 'rejected')
  );

-- Workers can create a processing payout, but cannot mark it paid.
drop policy if exists "payouts_update_own" on public.payouts;
create policy "payouts_update_own"
  on public.payouts for update
  to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid() and status in ('processing', 'pending'));

-- Support inbox is limited to the signed-in owner. Anonymous access is revoked.
alter table public.support_conversations add column if not exists user_id uuid references public.profiles (id) on delete cascade;

revoke all on table public.support_conversations from anon;
revoke all on table public.support_messages from anon;
grant select, insert, update on public.support_conversations to authenticated;
grant select, insert on public.support_messages to authenticated;

drop policy if exists support_conversations_rw on public.support_conversations;
drop policy if exists support_conversations_own on public.support_conversations;
create policy support_conversations_own on public.support_conversations
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists support_messages_rw on public.support_messages;
drop policy if exists support_messages_own on public.support_messages;
create policy support_messages_own on public.support_messages
  for all to authenticated
  using (
    exists (
      select 1 from public.support_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.support_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

notify pgrst, 'reload schema';
