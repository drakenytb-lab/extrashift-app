-- worker-v39: live verification writes and persisted IBAN.
-- Safe to run after 20261219120000_persona_verification.sql.

drop policy if exists "verifications_insert_own" on public.verifications;
create policy "verifications_insert_own"
  on public.verifications for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and status in ('pending', 'in_progress', 'submitted', 'approved', 'verified', 'rejected')
  );

drop policy if exists "verifications_update_own_pending" on public.verifications;
drop policy if exists "verifications_update_own" on public.verifications;
create policy "verifications_update_own"
  on public.verifications for update
  to authenticated
  using (worker_id = auth.uid())
  with check (
    worker_id = auth.uid()
    and status in ('pending', 'in_progress', 'submitted', 'approved', 'verified', 'rejected')
  );

alter table public.profiles add column if not exists iban text;

notify pgrst, 'reload schema';
