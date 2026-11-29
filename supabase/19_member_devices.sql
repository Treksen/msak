-- 19 · Signed-in devices (OWNER ONLY) + owner protection
-- Run after 18. Safe to run again.
-- Records each device a person signs in on: device/browser, network address, approximate town
-- (worked out by Vercel from the connection), first seen, last active, signed out.
-- Only ONE administrator — the owner — can see it. Other admins can't, even though they have full control.
-- Other admins also can't remove the owner's admin rights, change the owner's email or profile,
-- or delete the owner's account. Records unused for 180 days are deleted.
--
-- ▶ Before running, put YOUR login email in the line marked "OWNER EMAIL" at the bottom.

-- the owner flag (one owner at most; can't be changed from the portal — no update grant on admins)
alter table public.admins add column if not exists is_owner boolean not null default false;
create unique index if not exists admins_one_owner on public.admins (is_owner) where is_owner;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid() and a.is_owner);
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- nobody but the owner can take away the owner's admin rights (also blocks deleting the owner's account)
create or replace function public.protect_owner_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.is_owner and auth.uid() is not null and auth.uid() <> old.user_id then
    raise exception 'The owner''s administrator rights and account can only be changed by the owner.' using errcode = '42501';
  end if;
  return old;
end;
$$;
drop trigger if exists admins_protect_owner on public.admins;
create trigger admins_protect_owner before delete on public.admins
  for each row execute function public.protect_owner_admin();

-- other admins can't change the owner's sign-in email
create or replace function public.protect_owner_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email
     and auth.uid() is not null and auth.uid() <> old.id
     and exists (select 1 from public.admins a where a.user_id = old.id and a.is_owner) then
    raise exception 'Only the owner can change the owner''s email.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists users_protect_owner_email on auth.users;
create trigger users_protect_owner_email before update of email on auth.users
  for each row execute function public.protect_owner_email();

-- other admins can't edit or delete the owner's member profile
create or replace function public.protect_owner_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := case when tg_op = 'DELETE' then old.id else new.id end;
begin
  if auth.uid() is not null and auth.uid() <> v_id
     and exists (select 1 from public.admins a where a.user_id = v_id and a.is_owner)
     -- confirming membership (verification fields only) is still allowed
     and (tg_op = 'DELETE'
          or (to_jsonb(new) - array['verification', 'verified_at', 'verified_by', 'verification_note'])
             is distinct from (to_jsonb(old) - array['verification', 'verified_at', 'verified_by', 'verification_note'])) then
    raise exception 'Only the owner can change the owner''s profile.' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
drop trigger if exists profiles_protect_owner on public.profiles;
create trigger profiles_protect_owner before update or delete on public.profiles
  for each row execute function public.protect_owner_profile();

create table if not exists public.member_devices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null check (device_id ~ '^[A-Za-z0-9-]{8,64}$'),
  user_agent text,
  ip text,
  city text,
  country text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  signed_out_at timestamptz,
  unique (user_id, device_id)
);
create index if not exists member_devices_last_seen on public.member_devices (last_seen desc);

alter table public.member_devices enable row level security;
-- no policies: nobody reads or writes the table directly; only the two functions below
revoke all on public.member_devices from public, anon, authenticated;

-- Called by the app on sign-in / while in use (and with p_signed_out on sign-out).
create or replace function public.record_device(p_device_id text, p_city text default null, p_country text default null, p_signed_out boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_headers json;
  v_ua text;
  v_ip text;
begin
  if v_uid is null or p_device_id is null or p_device_id !~ '^[A-Za-z0-9-]{8,64}$' then
    return;
  end if;

  if p_signed_out then
    update public.member_devices set signed_out_at = now(), last_seen = now()
     where user_id = v_uid and device_id = p_device_id;
    return;
  end if;

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    v_headers := null;
  end;
  v_ua := left(v_headers ->> 'user-agent', 300);
  v_ip := left(btrim(coalesce(
            v_headers ->> 'cf-connecting-ip',
            v_headers ->> 'x-real-ip',
            split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1))), 64);

  insert into public.member_devices (user_id, device_id, user_agent, ip, city, country)
  values (v_uid, p_device_id, v_ua, nullif(v_ip, ''), left(nullif(btrim(p_city), ''), 80), left(nullif(btrim(p_country), ''), 8))
  on conflict (user_id, device_id) do update
    set user_agent = coalesce(excluded.user_agent, public.member_devices.user_agent),
        ip = coalesce(excluded.ip, public.member_devices.ip),
        city = coalesce(excluded.city, public.member_devices.city),
        country = coalesce(excluded.country, public.member_devices.country),
        last_seen = now(),
        signed_out_at = null;
end;
$$;

-- The owner's page.
create or replace function public.admin_devices()
returns table (
  id bigint,
  user_id uuid,
  full_name text,
  photo_path text,
  email text,
  is_admin boolean,
  user_agent text,
  ip text,
  city text,
  country text,
  first_seen timestamptz,
  last_seen timestamptz,
  signed_out_at timestamptz
) language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then
    raise exception 'Only the owner can see signed-in devices.' using errcode = '42501';
  end if;
  delete from public.member_devices md where md.last_seen < now() - interval '180 days';
  return query
    select d.id, d.user_id, p.full_name, p.photo_path, u.email::text,
           exists (select 1 from public.admins a where a.user_id = d.user_id),
           d.user_agent, d.ip, d.city, d.country, d.first_seen, d.last_seen, d.signed_out_at
      from public.member_devices d
      join auth.users u on u.id = d.user_id
      left join public.profiles p on p.id = d.user_id
     order by d.last_seen desc;
end;
$$;

revoke all on function public.record_device(text, text, text, boolean) from public, anon;
grant execute on function public.record_device(text, text, text, boolean) to authenticated;
revoke all on function public.admin_devices() from public, anon;
grant execute on function public.admin_devices() to authenticated;

-- ▶ OWNER EMAIL: replace YOUR-EMAIL@example.com with the email you sign in with as admin.
do $owner$
declare
  v_email text := 'YOUR-EMAIL@example.com';
  v_id uuid;
begin
  if lower(v_email) = 'colltreks1@gmail.com' then
    raise notice 'Owner not changed — put your email in the OWNER EMAIL line to set it.';
    return;
  end if;
  select id into v_id from auth.users where lower(email) = lower(btrim(v_email));
  if v_id is null then
    raise exception 'No account with the email %. Check the spelling.', v_email;
  end if;
  if not exists (select 1 from public.admins where user_id = v_id) then
    raise exception '% is not an administrator yet.', v_email;
  end if;
  update public.admins set is_owner = false where is_owner and user_id <> v_id;
  update public.admins set is_owner = true where user_id = v_id;
end
$owner$;

notify pgrst, 'reload schema';

-- shows who the owner is now
select u.email as owner from public.admins a join auth.users u on u.id = a.user_id where a.is_owner;
