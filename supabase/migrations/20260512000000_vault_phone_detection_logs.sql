-- Vault Phone Detection Logs table
-- Tracks external device (phone/camera) detection events during vault access
-- Used for security audit trail and compliance reporting

create table if not exists public.vault_phone_detection_logs (
  id uuid primary key default gen_random_uuid(),

  -- User and context
  user_id uuid not null references auth.users(id) on delete cascade,
  screen text not null check (screen in ('vault', 'viewer')),

  -- Detection details
  event_type text not null check (event_type in ('DETECTED', 'CLEARED')),
  confidence float8 not null check (confidence >= 0 and confidence <= 1),

  -- Metadata and audit
  timestamp timestamptz not null default now(),
  device_info jsonb,
  metadata jsonb,

  created_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_vault_phone_detection_user_id on public.vault_phone_detection_logs(user_id);
create index if not exists idx_vault_phone_detection_timestamp on public.vault_phone_detection_logs(timestamp desc);
create index if not exists idx_vault_phone_detection_user_time on public.vault_phone_detection_logs(user_id, timestamp desc);
create index if not exists idx_vault_phone_detection_event_type on public.vault_phone_detection_logs(event_type);

-- Enable RLS (Row Level Security)
alter table public.vault_phone_detection_logs enable row level security;

-- Policy: Users can only see their own detection logs
drop policy if exists "Users can view their own phone detection logs" on public.vault_phone_detection_logs;
create policy "Users can view their own phone detection logs"
  on public.vault_phone_detection_logs
  for select
  using (auth.uid() = user_id);

-- Policy: Users can only insert their own detection logs
drop policy if exists "Users can insert their own phone detection logs" on public.vault_phone_detection_logs;
create policy "Users can insert their own phone detection logs"
  on public.vault_phone_detection_logs
  for insert
  with check (auth.uid() = user_id);

-- Documentation
comment on table public.vault_phone_detection_logs is 'Audit log for external device detection during vault/viewer access. Used for security compliance and anomaly detection.';
comment on column public.vault_phone_detection_logs.confidence is 'Confidence score (0-1) of the detection. Higher = more certain it was a phone/camera.';
comment on column public.vault_phone_detection_logs.device_info is 'Device-specific metadata (OS, model, app version, session ID, etc.)';
comment on column public.vault_phone_detection_logs.metadata is 'Additional context (e.g., detection model version, frame count, class detected)';
