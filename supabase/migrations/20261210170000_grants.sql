-- Tables created in the SQL editor are not granted to the API roles.
-- Without these grants PostgREST returns "permission denied for table ..." (42501)
-- even when row-level security policies exist.
-- Run this once in the Supabase SQL editor after 20261210120000_init.sql.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.companies to authenticated;
grant select, insert, update, delete on table public.shifts to authenticated;
grant select, insert, update, delete on table public.applications to authenticated;

grant all on table public.profiles to service_role;
grant all on table public.companies to service_role;
grant all on table public.shifts to service_role;
grant all on table public.applications to service_role;

notify pgrst, 'reload schema';
