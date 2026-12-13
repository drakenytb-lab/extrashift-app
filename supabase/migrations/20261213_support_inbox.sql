-- Support inbox. The app uses the anon key only. The service_role key stays on the server.
-- Apply this in the Supabase SQL editor, then deploy supabase/functions/support-ai.

create table if not exists public.support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_email text not null default '',
  user_name text not null default '',
  client_token text not null default '',
  kind text not null check (kind in ('ai', 'agent')),
  language text not null default 'en' check (language in ('en', 'nl')),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.support_conversations (id) on delete cascade,
  sender text not null check (sender in ('user', 'ai', 'agent')),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_conversations_queue
  on public.support_conversations (created_at)
  where kind = 'agent' and status = 'open';

create index if not exists support_messages_conversation
  on public.support_messages (conversation_id, created_at);

alter table public.support_conversations enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists support_conversations_rw on public.support_conversations;
create policy support_conversations_rw on public.support_conversations
  for all to anon, authenticated using (true) with check (true);

drop policy if exists support_messages_rw on public.support_messages;
create policy support_messages_rw on public.support_messages
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update on public.support_conversations to anon, authenticated;
grant select, insert on public.support_messages to anon, authenticated;

alter table public.support_conversations replica identity full;
alter table public.support_messages replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.support_conversations;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.support_messages;
exception
  when duplicate_object then null;
end $$;
