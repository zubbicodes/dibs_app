-- Audit log table used across the app (login, enrollment, vault access, uploads).
-- Baseline: this table was first created by hand in the dashboard; this migration
-- records its shape so new environments match production. Safe to re-run.

create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc'::text, now()),
  user_id uuid references auth.users(id) on delete cascade,
  name text,
  details text,
  device text,
  status text,
  type text
);

alter table public.logs enable row level security;

drop policy if exists "Users can view their own logs" on public.logs;
create policy "Users can view their own logs"
  on public.logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own logs" on public.logs;
create policy "Users can insert their own logs"
  on public.logs for insert
  with check (auth.uid() = user_id);

create index if not exists idx_logs_user_created on public.logs(user_id, created_at desc);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'logs'
  ) then
    alter publication supabase_realtime add table public.logs;
  end if;
end;
$$;
