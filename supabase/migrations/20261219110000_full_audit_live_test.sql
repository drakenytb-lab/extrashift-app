-- Full live-test audit. Safe to run in the Supabase SQL editor after
-- 20261210120000_init.sql, 20261210170000_grants.sql and 20261219100000_live_test.sql.

-- Profiles: a signed-in worker can create the row if the signup trigger missed it.
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Applications: worker may book and advance their own row through the live statuses.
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
  with check (worker_id = auth.uid());

-- Employer can approve hours by setting applications.status = 'approved'.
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

-- Payouts: worker creates processing rows and can confirm receipt (processing -> paid).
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

drop policy if exists "payouts_update_own" on public.payouts;
create policy "payouts_update_own"
  on public.payouts for update
  to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid() and status in ('processing', 'pending', 'paid'));

-- Verifications stay pending until the project owner marks them verified.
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

-- Private ID photos. Upload is optional for the live test; the verification row is the source of truth.
insert into storage.buckets (id, name, public)
values ('verification-docs', 'verification-docs', false)
on conflict (id) do nothing;

drop policy if exists "verification_docs_insert_own" on storage.objects;
create policy "verification_docs_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_docs_select_own" on storage.objects;
create policy "verification_docs_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_docs_update_own" on storage.objects;
create policy "verification_docs_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.applications to authenticated;
grant select, insert, update on table public.payouts to authenticated;
grant select, insert, update on table public.verifications to authenticated;

notify pgrst, 'reload schema';

-- Live test:
-- update public.verifications set status = 'verified', reviewed_at = now() where worker_id = '<worker-uuid>';
-- update public.applications set status = 'approved' where id = '<application-id>';
