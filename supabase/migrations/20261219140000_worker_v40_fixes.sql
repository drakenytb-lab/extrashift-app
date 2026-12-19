-- worker-v40: persist payout type. Safe to run after earlier payout migrations.

alter table public.payouts add column if not exists type text not null default 'directpay';

notify pgrst, 'reload schema';
