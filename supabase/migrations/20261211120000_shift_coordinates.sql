-- Optional map point for a shift. Null until the employer geocodes the address.
-- Run this in the Supabase SQL editor.

alter table public.shifts
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

notify pgrst, 'reload schema';
