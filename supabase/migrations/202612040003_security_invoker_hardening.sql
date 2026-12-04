-- FindBlood Tamil Nadu: Security Invoker Hardening & Public-Safe Projections
-- Eliminates all SECURITY DEFINER functions from public schema while preserving strict PII isolation.

-- 1. Public-safe masked donor directory projection (no user_id, area, bio, or donation dates)
create table if not exists public.donor_directory (
  donor_id bigint primary key references public.donor_profiles(id) on delete cascade,
  display_name text not null,
  blood_group text not null,
  district_id bigint references public.districts(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  availability_status text not null,
  verification_status text not null,
  total_donations integer not null default 0
);
create index if not exists donor_directory_match_idx on public.donor_directory (availability_status, blood_group, district_id);
create index if not exists donor_directory_district_id_idx on public.donor_directory (district_id);
create index if not exists donor_directory_city_id_idx on public.donor_directory (city_id);

alter table public.donor_directory enable row level security;
grant select on public.donor_directory to anon, authenticated;

create policy "donor_directory_select_available" on public.donor_directory
  for select to anon, authenticated
  using (availability_status = 'AVAILABLE');

-- 2. Public aggregate platform metrics projection (zero PII)
create table if not exists public.platform_stats (
  id boolean primary key default true check (id),
  total_donors bigint not null default 0,
  active_requests bigint not null default 0,
  fulfilled_requests bigint not null default 0,
  total_hospitals bigint not null default 0,
  total_bloodbanks bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.platform_stats enable row level security;
grant select on public.platform_stats to anon, authenticated;

create policy "platform_stats_select_public" on public.platform_stats
  for select to anon, authenticated
  using (true);

insert into public.platform_stats (id) values (true) on conflict (id) do nothing;

-- 3. Private sync triggers for donor_directory and platform_stats
create or replace function private.sync_donor_directory()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.donor_directory where donor_id = old.id;
    return old;
  end if;

  insert into public.donor_directory (
    donor_id, display_name, blood_group, district_id, city_id,
    availability_status, verification_status, total_donations
  ) values (
    new.id, new.display_name, new.blood_group, new.district_id, new.city_id,
    new.availability_status, new.verification_status, new.total_donations
  )
  on conflict (donor_id) do update set
    display_name = excluded.display_name,
    blood_group = excluded.blood_group,
    district_id = excluded.district_id,
    city_id = excluded.city_id,
    availability_status = excluded.availability_status,
    verification_status = excluded.verification_status,
    total_donations = excluded.total_donations;

  return new;
end;
$$;

create or replace trigger trg_sync_donor_directory
  after insert or update or delete on public.donor_profiles
  for each row execute function private.sync_donor_directory();

create or replace function private.refresh_platform_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.platform_stats (
    id, total_donors, active_requests, fulfilled_requests, total_hospitals, total_bloodbanks, updated_at
  ) values (
    true,
    (select count(*) from public.donor_profiles),
    (select count(*) from public.blood_requests where status not in ('FULFILLED', 'CANCELLED')),
    (select count(*) from public.blood_requests where status = 'FULFILLED'),
    (select count(*) from public.hospital_profiles where verification_status = 'VERIFIED'),
    (select count(*) from public.blood_bank_profiles where verification_status = 'VERIFIED'),
    now()
  )
  on conflict (id) do update set
    total_donors = excluded.total_donors,
    active_requests = excluded.active_requests,
    fulfilled_requests = excluded.fulfilled_requests,
    total_hospitals = excluded.total_hospitals,
    total_bloodbanks = excluded.total_bloodbanks,
    updated_at = now();

  return null;
end;
$$;

create or replace trigger trg_stats_donor
  after insert or delete on public.donor_profiles
  for each statement execute function private.refresh_platform_stats();

create or replace trigger trg_stats_request
  after insert or update or delete on public.blood_requests
  for each statement execute function private.refresh_platform_stats();

create or replace trigger trg_stats_hospital
  after insert or update or delete on public.hospital_profiles
  for each statement execute function private.refresh_platform_stats();

create or replace trigger trg_stats_bloodbank
  after insert or update or delete on public.blood_bank_profiles
  for each statement execute function private.refresh_platform_stats();

-- 4. Private workflow triggers so public RPCs can be strictly SECURITY INVOKER
create or replace function private.on_request_response_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.blood_requests;
begin
  select * into v_req from public.blood_requests where id = new.blood_request_id;
  if not found then
    return new;
  end if;

  if new.response_type = 'CAN_HELP' then
    if v_req.status = 'SEARCHING' then
      update public.blood_requests
      set status = 'DONOR_CONTACTED', updated_at = now()
      where id = new.blood_request_id;
    end if;

    insert into public.notifications (user_id, title, message, notification_type, link)
    values (
      v_req.requester_id,
      'Donor Responded!',
      format('Donor %s responded to your request for %s blood at %s.', new.donor_display_name, v_req.blood_group, v_req.hospital_name),
      'RESPONSE_RECEIVED',
      'seeker-dashboard'
    );
  end if;

  return new;
end;
$$;

create or replace trigger trg_request_response_saved
  after insert or update on public.request_responses
  for each row execute function private.on_request_response_saved();

create or replace function private.on_connection_request_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_donor public.donor_profiles;
  v_requester_name text;
begin
  select * into v_donor from public.donor_profiles where id = new.donor_id and availability_status = 'AVAILABLE';
  if not found then
    raise exception 'Available donor not found' using errcode = 'P0002';
  end if;

  if v_donor.user_id = new.requester_id then
    raise exception 'Cannot request connection to yourself' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.connection_requests
    where requester_id = new.requester_id
      and donor_id = new.donor_id
      and id <> new.id
      and created_at > now() - interval '12 hours'
  ) then
    raise exception 'You have already sent a connection request to this donor recently' using errcode = '23505';
  end if;

  select private.mask_display_name(first_name, last_name) into v_requester_name
  from public.profiles where id = new.requester_id;

  insert into public.notifications (user_id, title, message, notification_type, link)
  values (
    v_donor.user_id,
    'Blood Connection Request',
    format('%s is requesting a %s blood donation connection. Check your donor dashboard for active requests.', coalesce(v_requester_name, 'A blood seeker'), upper(new.blood_group)),
    'MATCH_FOUND',
    'donor-dashboard'
  );

  return new;
end;
$$;

create or replace trigger trg_connection_request_created
  after insert on public.connection_requests
  for each row execute function private.on_connection_request_created();

create or replace function private.on_org_verification_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.verification_status is distinct from old.verification_status and new.verification_status in ('VERIFIED', 'REJECTED') then
    update public.profiles
    set is_verified = (new.verification_status = 'VERIFIED'), updated_at = now()
    where id = new.user_id;

    insert into public.notifications (user_id, title, message, notification_type, link)
    values (
      new.user_id,
      case when new.verification_status = 'VERIFIED' then 'Organization Verified' else 'Verification Update' end,
      format('Your organization %s verification status has been updated to %s.', new.name, new.verification_status),
      'SYSTEM_NOTICE',
      'hospital-dashboard'
    );
  end if;

  return new;
end;
$$;

create or replace trigger trg_hospital_verification_changed
  after update on public.hospital_profiles
  for each row execute function private.on_org_verification_changed();

create or replace trigger trg_bloodbank_verification_changed
  after update on public.blood_bank_profiles
  for each row execute function private.on_org_verification_changed();

-- Allow authenticated users to insert connection_requests under RLS
grant insert on public.connection_requests to authenticated;
create policy "connection_requests_insert_own" on public.connection_requests
  for insert to authenticated
  with check ((select auth.uid()) = requester_id);

-- 5. Recreate all public RPC functions as SECURITY INVOKER
create or replace function public.find_matching_donors(
  p_blood_group text,
  p_district_name text default null,
  p_city_name text default null,
  p_urgency text default 'NORMAL',
  p_limit integer default 20
)
returns table (
  donor_id bigint,
  display_name text,
  blood_group text,
  district_name text,
  city_name text,
  availability_status text,
  verification_status text,
  match_score numeric,
  is_exact_match boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with compat as (
    select case upper(coalesce(p_blood_group, ''))
      when 'A+'  then array['A+', 'A-', 'O+', 'O-']
      when 'A-'  then array['A-', 'O-']
      when 'B+'  then array['B+', 'B-', 'O+', 'O-']
      when 'B-'  then array['B-', 'O-']
      when 'AB+' then array['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
      when 'AB-' then array['AB-', 'A-', 'B-', 'O-']
      when 'O+'  then array['O+', 'O-']
      when 'O-'  then array['O-']
      else array[]::text[]
    end as groups
  )
  select
    dd.donor_id,
    dd.display_name,
    dd.blood_group,
    coalesce(d.name, '') as district_name,
    coalesce(c.name, '') as city_name,
    dd.availability_status,
    dd.verification_status,
    round((
      (
        case when upper(dd.blood_group) = upper(p_blood_group) then 50.0 else 35.0 end +
        case
          when nullif(trim(coalesce(p_city_name, '')), '') is not null
               and c.name is not null
               and lower(c.name) = lower(trim(p_city_name)) then 35.0
          when nullif(trim(coalesce(p_district_name, '')), '') is not null
               and d.name is not null
               and lower(d.name) = lower(trim(p_district_name)) then 25.0
          else 10.0
        end +
        case when dd.verification_status = 'VERIFIED' then 10.0 else 0.0 end +
        least(dd.total_donations * 2, 10)::numeric
      ) *
      case upper(coalesce(p_urgency, 'NORMAL'))
        when 'EMERGENCY' then 1.4
        when 'URGENT' then 1.2
        else 1.0
      end
    )::numeric, 1) as match_score,
    (upper(dd.blood_group) = upper(p_blood_group)) as is_exact_match
  from public.donor_directory dd
  cross join compat
  left join public.districts d on d.id = dd.district_id
  left join public.cities c on c.id = dd.city_id
  where dd.availability_status = 'AVAILABLE'
    and dd.blood_group = any(compat.groups)
  order by match_score desc, dd.total_donations desc, dd.donor_id asc
  limit greatest(1, least(coalesce(p_limit, 20), 50));
$$;
revoke execute on function public.find_matching_donors(text, text, text, text, integer) from public;
grant execute on function public.find_matching_donors(text, text, text, text, integer) to anon, authenticated;

create or replace function public.find_matching_blood_banks(
  p_blood_group text,
  p_district_name text default null,
  p_limit integer default 10
)
returns table (
  inventory_id bigint,
  organization_name text,
  organization_type text,
  blood_group text,
  units_available integer,
  status text,
  district_name text,
  phone text,
  emergency_helpline text,
  last_updated timestamptz,
  match_score numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  with compat as (
    select case upper(coalesce(p_blood_group, ''))
      when 'A+'  then array['A+', 'A-', 'O+', 'O-']
      when 'A-'  then array['A-', 'O-']
      when 'B+'  then array['B+', 'B-', 'O+', 'O-']
      when 'B-'  then array['B-', 'O-']
      when 'AB+' then array['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
      when 'AB-' then array['AB-', 'A-', 'B-', 'O-']
      when 'O+'  then array['O+', 'O-']
      when 'O-'  then array['O-']
      else array[]::text[]
    end as groups
  )
  select
    inv.id as inventory_id,
    coalesce(bb.name, h.name) as organization_name,
    case when bb.id is not null then 'Blood Bank' else 'Hospital' end as organization_type,
    inv.blood_group,
    inv.units_available,
    inv.status,
    coalesce(d.name, '') as district_name,
    coalesce(bb.phone, h.phone) as phone,
    coalesce(bb.emergency_helpline, h.emergency_helpline) as emergency_helpline,
    inv.last_updated,
    round((
      case when upper(inv.blood_group) = upper(p_blood_group) then 50.0 else 30.0 end +
      case
        when nullif(trim(coalesce(p_district_name, '')), '') is not null
             and d.name is not null
             and lower(d.name) = lower(trim(p_district_name)) then 35.0
        else 15.0
      end
    )::numeric, 1) as match_score
  from public.blood_inventories inv
  cross join compat
  left join public.blood_bank_profiles bb on bb.id = inv.blood_bank_id and bb.verification_status = 'VERIFIED'
  left join public.hospital_profiles h on h.id = inv.hospital_id and h.verification_status = 'VERIFIED'
  left join public.districts d on d.id = coalesce(bb.district_id, h.district_id)
  where inv.units_available > 0
    and inv.blood_group = any(compat.groups)
    and (bb.id is not null or h.id is not null)
  order by match_score desc, inv.units_available desc, inv.id asc
  limit greatest(1, least(coalesce(p_limit, 10), 50));
$$;
revoke execute on function public.find_matching_blood_banks(text, text, integer) from public;
grant execute on function public.find_matching_blood_banks(text, text, integer) to anon, authenticated;

create or replace function public.get_public_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'total_donors', total_donors,
    'active_requests', active_requests,
    'fulfilled_requests', fulfilled_requests,
    'total_hospitals', total_hospitals,
    'total_bloodbanks', total_bloodbanks
  )
  from public.platform_stats
  where id = true;
$$;
revoke execute on function public.get_public_stats() from public;
grant execute on function public.get_public_stats() to anon, authenticated;

create or replace function public.respond_to_blood_request(
  p_request_id bigint,
  p_response_type text,
  p_message text default ''
)
returns public.request_responses
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests;
  v_resp public.request_responses;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_response_type not in ('CAN_HELP', 'NOT_AVAILABLE') then
    raise exception 'Invalid response type' using errcode = '22023';
  end if;

  select * into v_req from public.blood_requests where id = p_request_id;
  if not found then
    raise exception 'Blood request not found' using errcode = 'P0002';
  end if;

  if v_req.requester_id = v_uid then
    raise exception 'Cannot respond to your own blood request' using errcode = '22023';
  end if;

  insert into public.request_responses (blood_request_id, donor_user_id, response_type, message)
  values (p_request_id, v_uid, p_response_type, nullif(trim(coalesce(p_message, '')), ''))
  on conflict (blood_request_id, donor_user_id)
  do update set
    response_type = excluded.response_type,
    message = excluded.message
  returning * into v_resp;

  return v_resp;
end;
$$;
revoke execute on function public.respond_to_blood_request(bigint, text, text) from public, anon;
grant execute on function public.respond_to_blood_request(bigint, text, text) to authenticated;

create or replace function public.request_donor_connection(
  p_donor_id bigint,
  p_blood_group text,
  p_message text default null
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_conn_id bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.connection_requests (requester_id, donor_id, blood_group, message)
  values (v_uid, p_donor_id, upper(p_blood_group), nullif(trim(coalesce(p_message, '')), ''))
  returning id into v_conn_id;

  return v_conn_id;
end;
$$;
revoke execute on function public.request_donor_connection(bigint, text, text) from public, anon;
grant execute on function public.request_donor_connection(bigint, text, text) to authenticated;

create or replace function public.batch_update_inventory(p_items jsonb)
returns setof public.blood_inventories
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_hospital_id bigint;
  v_bb_id bigint;
  v_item jsonb;
  v_bg text;
  v_units integer;
  v_status text;
  v_row public.blood_inventories;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id into v_hospital_id from public.hospital_profiles where user_id = v_uid;
  if v_hospital_id is null then
    select id into v_bb_id from public.blood_bank_profiles where user_id = v_uid;
  end if;

  if v_hospital_id is null and v_bb_id is null then
    raise exception 'User must have a hospital or blood bank profile' using errcode = '42501';
  end if;

  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'Inventory payload must be a JSON array' using errcode = '22023';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_bg := upper(coalesce(v_item->>'blood_group', ''));
    if v_bg not in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') then
      raise exception 'Invalid blood group: %', v_bg using errcode = '22023';
    end if;

    v_units := greatest(0, coalesce((v_item->>'units_available')::integer, 0));
    v_status := case
      when v_units = 0 then 'OUT_OF_STOCK'
      when v_units <= 3 then 'CRITICAL'
      else 'AVAILABLE'
    end;

    if v_hospital_id is not null then
      insert into public.blood_inventories (hospital_id, blood_group, units_available, status, last_updated)
      values (v_hospital_id, v_bg, v_units, v_status, now())
      on conflict (hospital_id, blood_group) where hospital_id is not null
      do update set
        units_available = excluded.units_available,
        status = excluded.status,
        last_updated = now()
      returning * into v_row;
    else
      insert into public.blood_inventories (blood_bank_id, blood_group, units_available, status, last_updated)
      values (v_bb_id, v_bg, v_units, v_status, now())
      on conflict (blood_bank_id, blood_group) where blood_bank_id is not null
      do update set
        units_available = excluded.units_available,
        status = excluded.status,
        last_updated = now()
      returning * into v_row;
    end if;

    return next v_row;
  end loop;
end;
$$;
revoke execute on function public.batch_update_inventory(jsonb) from public, anon;
grant execute on function public.batch_update_inventory(jsonb) to authenticated;

create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not (select private.is_admin()) then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'overview', jsonb_build_object(
      'total_users', (select count(*) from public.profiles),
      'total_donors', (select count(*) from public.donor_profiles),
      'total_seekers', (select count(*) from public.profiles where role = 'SEEKER'),
      'total_hospitals', (select count(*) from public.hospital_profiles),
      'total_bloodbanks', (select count(*) from public.blood_bank_profiles)
    ),
    'requests', jsonb_build_object(
      'active', (select count(*) from public.blood_requests where status not in ('FULFILLED', 'CANCELLED')),
      'emergency', (select count(*) from public.blood_requests where urgency = 'EMERGENCY' and status not in ('FULFILLED', 'CANCELLED')),
      'fulfilled', (select count(*) from public.blood_requests where status = 'FULFILLED'),
      'cancelled', (select count(*) from public.blood_requests where status = 'CANCELLED'),
      'total', (select count(*) from public.blood_requests)
    ),
    'breakdown', jsonb_build_object(
      'by_blood_group', coalesce(
        (select jsonb_object_agg(blood_group, cnt)
         from (select blood_group, count(*) as cnt from public.blood_requests group by blood_group) bg),
        '{}'::jsonb
      ),
      'requests_by_district', coalesce(
        (select jsonb_object_agg(dist_name, cnt)
         from (
           select coalesce(d.name, 'Unknown') as dist_name, count(*) as cnt
           from public.blood_requests r
           left join public.districts d on d.id = r.district_id
           group by coalesce(d.name, 'Unknown')
         ) rd),
        '{}'::jsonb
      ),
      'donors_by_district', coalesce(
        (select jsonb_object_agg(dist_name, cnt)
         from (
           select coalesce(d.name, 'Unknown') as dist_name, count(*) as cnt
           from public.donor_profiles dp
           left join public.districts d on d.id = dp.district_id
           group by coalesce(d.name, 'Unknown')
         ) dd),
        '{}'::jsonb
      )
    ),
    'verifications', jsonb_build_object(
      'pending_hospitals', (select count(*) from public.hospital_profiles where verification_status = 'PENDING'),
      'pending_bloodbanks', (select count(*) from public.blood_bank_profiles where verification_status = 'PENDING'),
      'total_pending', (
        (select count(*) from public.hospital_profiles where verification_status = 'PENDING') +
        (select count(*) from public.blood_bank_profiles where verification_status = 'PENDING')
      ),
      'pending_queue', coalesce(
        (select jsonb_agg(item order by created_at asc) from (
          select
            'hospital'::text as org_type,
            h.id,
            h.name,
            coalesce(d.name, 'Tamil Nadu') as district_name,
            coalesce(h.license_number, 'N/A') as license_number,
            h.created_at
          from public.hospital_profiles h
          left join public.districts d on d.id = h.district_id
          where h.verification_status = 'PENDING'
          union all
          select
            'blood_bank'::text as org_type,
            b.id,
            b.name,
            coalesce(d.name, 'Tamil Nadu') as district_name,
            coalesce(b.license_number, 'N/A') as license_number,
            b.created_at
          from public.blood_bank_profiles b
          left join public.districts d on d.id = b.district_id
          where b.verification_status = 'PENDING'
        ) item),
        '[]'::jsonb
      )
    )
  ) into v_result;

  return v_result;
end;
$$;
revoke execute on function public.get_admin_analytics() from public, anon;
grant execute on function public.get_admin_analytics() to authenticated;

create or replace function public.admin_verify_organization(
  p_org_type text,
  p_org_id bigint,
  p_status text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_name text;
begin
  if auth.uid() is null or not (select private.is_admin()) then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;

  if p_status not in ('VERIFIED', 'REJECTED') then
    raise exception 'Status must be VERIFIED or REJECTED' using errcode = '22023';
  end if;

  if p_org_type = 'hospital' then
    update public.hospital_profiles
    set verification_status = p_status, updated_at = now()
    where id = p_org_id
    returning user_id, name into v_user_id, v_name;
  elsif p_org_type = 'blood_bank' then
    update public.blood_bank_profiles
    set verification_status = p_status, updated_at = now()
    where id = p_org_id
    returning user_id, name into v_user_id, v_name;
  else
    raise exception 'Invalid organization type' using errcode = '22023';
  end if;

  if v_user_id is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;

  return jsonb_build_object('org_type', p_org_type, 'id', p_org_id, 'name', v_name, 'verification_status', p_status);
end;
$$;
revoke execute on function public.admin_verify_organization(text, bigint, text) from public, anon;
grant execute on function public.admin_verify_organization(text, bigint, text) to authenticated;
