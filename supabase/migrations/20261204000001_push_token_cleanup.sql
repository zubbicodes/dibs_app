-- 1. Let users remove their own push tokens (called on sign-out).
drop policy if exists "push_tokens_delete_own" on public.push_tokens;
create policy "push_tokens_delete_own"
  on public.push_tokens for delete
  using (auth.uid() = user_id);

-- 2. Register a device's push token for the signed-in user.
-- A device token is unique, so if it is still attached to a previous user of the
-- same phone (e.g. the app was uninstalled or the session expired without a clean
-- sign-out), it is moved to the current user. A plain upsert cannot do that because
-- RLS hides and protects the other user's row.
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if p_token is null or length(trim(p_token)) = 0 then
    raise exception 'Missing push token' using errcode = '22023';
  end if;

  insert into public.push_tokens (user_id, token, platform)
  values (v_user, p_token, p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
end;
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- 3. Remove leftover dashboard test policies that pointed at a file that no longer exists.
drop policy if exists "Give access to a file to user 1uo56a_0" on storage.objects;
drop policy if exists "Give access to a file to user 1uo56a_1" on storage.objects;
drop policy if exists "Give access to a file to user 1uo56a_2" on storage.objects;
drop policy if exists "Give access to a file to user 1uo56a_3" on storage.objects;
