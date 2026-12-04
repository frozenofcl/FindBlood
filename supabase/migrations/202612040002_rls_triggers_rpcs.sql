-- FindBlood Tamil Nadu: RLS Policies, Triggers, Auth Sync, and RPC Functions

-- Give authenticated role usage on private schema ONLY for RLS helper evaluation
grant usage on schema private to authenticated, supabase_auth_admin;

-- 1. Helper functions in private schema
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'ADMIN'
  );
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function private.mask_display_name(p_first text, p_last text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(
    coalesce(nullif(trim(p_first), ''), 'Donor') ||
    case
      when coalesce(trim(p_last), '') <> '' then ' ' || left(trim(p_last), 1) || '.'
      else ''
    end
  );
$$;

create or replace function private.compatible_donor_groups(p_recipient_group text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case upper(coalesce(p_recipient_group, ''))
    when 'A+'  then array['A+', 'A-', 'O+', 'O-']
    when 'A-'  then array['A-', 'O-']
    when 'B+'  then array['B+', 'B-', 'O+', 'O-']
    when 'B-'  then array['B-', 'O-']
    when 'AB+' then array['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    when 'AB-' then array['AB-', 'A-', 'B-', 'O-']
    when 'O+'  then array['O+', 'O-']
    when 'O-'  then array['O-']
    else array[]::text[]
  end;
$$;

-- 2. Auth signup sync trigger (never trusts metadata for ADMIN or is_verified)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := upper(coalesce(v_meta->>'role', 'DONOR'));
  v_first text := coalesce(nullif(trim(v_meta->>'first_name'), ''), split_part(coalesce(new.email, 'user'), '@', 1));
  v_last text := coalesce(trim(v_meta->>'last_name'), '');
  v_phone text := nullif(trim(v_meta->>'phone_number'), '');
  v_base_username text;
  v_username text;
  v_bg text := upper(coalesce(v_meta->>'blood_group', ''));
  v_district_id bigint;
  v_city_id bigint;
  v_org_name text := nullif(trim(v_meta->>'org_name'), '');
  v_org_address text := coalesce(nullif(trim(v_meta->>'org_address'), ''), 'Tamil Nadu');
  v_org_license text := nullif(trim(v_meta->>'license_number'), '');
  v_org_helpline text := nullif(trim(v_meta->>'emergency_helpline'), '');
begin
  if v_role not in ('DONOR', 'SEEKER', 'HOSPITAL', 'BLOOD_BANK') then
    v_role := 'DONOR';
  end if;

  v_base_username := regexp_replace(
    lower(coalesce(nullif(trim(v_meta->>'username'), ''), split_part(coalesce(new.email, new.id::text), '@', 1))),
    '[^a-z0-9_]+',
    '_',
    'g'
  );
  v_base_username := trim(both '_' from v_base_username);
  if v_base_username = '' then
    v_base_username := 'user';
  end if;

  v_username := v_base_username;
  if exists (select 1 from public.profiles where username = v_username) then
    v_username := v_base_username || '_' || left(replace(new.id::text, '-', ''), 6);
  end if;

  insert into public.profiles (
    id, username, email, first_name, last_name, role, phone_number, is_verified
  ) values (
    new.id, v_username, new.email, v_first, v_last, v_role, v_phone, false
  );

  if nullif(trim(v_meta->>'district_id'), '') ~ '^[0-9]+$' then
    select id into v_district_id from public.districts where id = (v_meta->>'district_id')::bigint;
  end if;
  if nullif(trim(v_meta->>'city_id'), '') ~ '^[0-9]+$' then
    select id into v_city_id from public.cities where id = (v_meta->>'city_id')::bigint;
  end if;

  if v_role = 'DONOR' and v_bg in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') then
    insert into public.donor_profiles (
      user_id, display_name, blood_group, district_id, city_id, area,
      availability_status, verification_status
    ) values (
      new.id,
      private.mask_display_name(v_first, v_last),
      v_bg,
      v_district_id,
      v_city_id,
      nullif(trim(v_meta->>'area'), ''),
      'AVAILABLE',
      'PENDING'
    );
  elsif v_role = 'HOSPITAL' and v_org_name is not null then
    insert into public.hospital_profiles (
      user_id, name, license_number, address, district_id, city_id,
      phone, email, emergency_helpline, verification_status
    ) values (
      new.id, v_org_name, v_org_license, v_org_address, v_district_id, v_city_id,
      coalesce(v_phone, 'Not provided'), new.email, v_org_helpline, 'PENDING'
    );
  elsif v_role = 'BLOOD_BANK' and v_org_name is not null then
    insert into public.blood_bank_profiles (
      user_id, name, license_number, address, district_id, city_id,
      phone, email, emergency_helpline, verification_status
    ) values (
      new.id, v_org_name, v_org_license, v_org_address, v_district_id, v_city_id,
      coalesce(v_phone, 'Not provided'), new.email, v_org_helpline, 'PENDING'
    );
  end if;

  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 3. Column guard triggers preventing privilege / verification tampering
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();

  if current_user in ('anon', 'authenticated') and not (select private.is_admin()) then
    if new.role is distinct from old.role then
      raise exception 'Insufficient privileges to modify role' using errcode = '42501';
    end if;
    if new.is_verified is distinct from old.is_verified then
      raise exception 'Insufficient privileges to modify verification status' using errcode = '42501';
    end if;
  end if;

  if new.first_name is distinct from old.first_name or new.last_name is distinct from old.last_name then
    update public.donor_profiles
    set display_name = private.mask_display_name(new.first_name, new.last_name),
        updated_at = now()
    where user_id = new.id;
  end if;

  return new;
end;
$$;

create or replace trigger trg_guard_profile_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

create or replace function private.guard_donor_profile_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first text;
  v_last text;
begin
  new.updated_at := now();

  select first_name, last_name into v_first, v_last
  from public.profiles
  where id = new.user_id;

  new.display_name := private.mask_display_name(v_first, v_last);

  if current_user in ('anon', 'authenticated') and pg_trigger_depth() = 0 and not (select private.is_admin()) then
    if tg_op = 'INSERT' then
      new.verification_status := 'PENDING';
      new.total_donations := 0;
    else
      if new.verification_status is distinct from old.verification_status then
        raise exception 'Insufficient privileges to modify donor verification status' using errcode = '42501';
      end if;
      if new.total_donations is distinct from old.total_donations then
        raise exception 'Donation totals are managed via donation records' using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace trigger trg_guard_donor_profile_write
  before insert or update on public.donor_profiles
  for each row execute function private.guard_donor_profile_write();

create or replace function private.guard_org_profile_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();

  if current_user in ('anon', 'authenticated') and pg_trigger_depth() = 0 and not (select private.is_admin()) then
    if tg_op = 'INSERT' then
      new.verification_status := 'PENDING';
    elsif new.verification_status is distinct from old.verification_status then
      raise exception 'Only administrators can verify or reject organizations' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create or replace trigger trg_guard_hospital_write
  before insert or update on public.hospital_profiles
  for each row execute function private.guard_org_profile_write();

create or replace trigger trg_guard_bloodbank_write
  before insert or update on public.blood_bank_profiles
  for each row execute function private.guard_org_profile_write();

-- 4. Workflow triggers (donation count, request notifications)
create or replace function private.on_donation_record_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.donor_profiles
  set total_donations = total_donations + 1,
      last_donation_date = greatest(coalesce(last_donation_date, new.donation_date), new.donation_date),
      updated_at = now()
  where id = new.donor_id;

  return new;
end;
$$;

create or replace trigger trg_donation_record_created
  after insert on public.donation_records
  for each row execute function private.on_donation_record_created();

create or replace function private.on_blood_request_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_district_name text;
begin
  if new.district_id is not null then
    select name into v_district_name from public.districts where id = new.district_id;

    insert into public.notifications (user_id, title, message, notification_type, link)
    select
      dp.user_id,
      case when new.urgency = 'EMERGENCY'
        then 'Emergency Blood Request Nearby'
        else 'Nearby Matching Blood Request'
      end,
      format(
        'A request for %s blood (%s unit(s)) at %s, %s needs your help!',
        new.blood_group,
        new.units_required,
        new.hospital_name,
        coalesce(v_district_name, 'Tamil Nadu')
      ),
      case when new.urgency = 'EMERGENCY' then 'EMERGENCY_ALERT' else 'MATCH_FOUND' end,
      'donor-dashboard'
    from public.donor_profiles dp
    where dp.district_id = new.district_id
      and dp.availability_status = 'AVAILABLE'
      and dp.blood_group = any(private.compatible_donor_groups(new.blood_group))
      and dp.user_id <> new.requester_id;
  end if;

  return new;
end;
$$;

create or replace trigger trg_blood_request_created
  after insert on public.blood_requests
  for each row execute function private.on_blood_request_created();

create or replace function private.on_blood_request_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications (user_id, title, message, notification_type, link)
    values (
      new.requester_id,
      'Request Status Updated',
      format('Your blood request for %s status has been updated to %s.', new.patient_name, replace(new.status, '_', ' ')),
      'REQUEST_UPDATE',
      'seeker-dashboard'
    );
  end if;

  return new;
end;
$$;

create or replace trigger trg_blood_request_updated
  after update on public.blood_requests
  for each row execute function private.on_blood_request_updated();

-- Add masked snapshot columns to request_responses so seekers see responder info without querying profiles
alter table public.request_responses
  add column if not exists donor_display_name text not null default 'Donor',
  add column if not exists donor_blood_group text not null default 'Unknown';

create or replace function private.populate_response_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first text;
  v_last text;
  v_bg text;
begin
  select p.first_name, p.last_name, dp.blood_group
  into v_first, v_last, v_bg
  from public.profiles p
  left join public.donor_profiles dp on dp.user_id = p.id
  where p.id = new.donor_user_id;

  new.donor_display_name := private.mask_display_name(v_first, v_last);
  new.donor_blood_group := coalesce(v_bg, 'Unknown');
  return new;
end;
$$;

create or replace trigger trg_populate_response_snapshot
  before insert or update on public.request_responses
  for each row execute function private.populate_response_snapshot();

create or replace function private.on_connection_request_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_donor_name text;
begin
  if new.status is distinct from old.status and new.status in ('ACCEPTED', 'DECLINED') then
    select display_name into v_donor_name from public.donor_profiles where id = new.donor_id;

    insert into public.notifications (user_id, title, message, notification_type, link)
    values (
      new.requester_id,
      case when new.status = 'ACCEPTED' then 'Donor Accepted Connection' else 'Connection Request Update' end,
      format(
        'Donor %s has %s your %s blood connection request.',
        coalesce(v_donor_name, 'Donor'),
        lower(new.status),
        new.blood_group
      ),
      'RESPONSE_RECEIVED',
      'seeker-dashboard'
    );
  end if;

  return new;
end;
$$;

create or replace trigger trg_connection_request_updated
  after update on public.connection_requests
  for each row execute function private.on_connection_request_updated();

-- 5. Table Grants (least privilege)
grant usage on schema public to anon, authenticated;

grant select on public.countries, public.states, public.districts, public.cities to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.donor_profiles to authenticated;
grant select, insert on public.donation_records to authenticated;

grant select on public.hospital_profiles, public.blood_bank_profiles, public.blood_inventories to anon, authenticated;
grant insert, update on public.hospital_profiles, public.blood_bank_profiles to authenticated;
grant insert, update, delete on public.blood_inventories to authenticated;

grant select, insert, update, delete on public.blood_requests to authenticated;
grant select, insert, update on public.request_responses to authenticated;
grant select, update on public.connection_requests to authenticated;
grant select, update on public.notifications to authenticated;

-- 6. Row Level Security Policies (optimized with (select auth.uid()), explicit TO role, WITH CHECK on updates)
-- Reference locations
create policy "locations_countries_read" on public.countries for select to anon, authenticated using (true);
create policy "locations_states_read" on public.states for select to anon, authenticated using (true);
create policy "locations_districts_read" on public.districts for select to anon, authenticated using (true);
create policy "locations_cities_read" on public.cities for select to anon, authenticated using (true);

-- Profiles (strictly private to owner or admin)
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

-- Donor profiles (strictly owner or admin; public discovery uses masked RPC)
create policy "donor_profiles_select_own_or_admin" on public.donor_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "donor_profiles_insert_own" on public.donor_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "donor_profiles_update_own_or_admin" on public.donor_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

-- Donation records
create policy "donation_records_select_own_or_admin" on public.donation_records
  for select to authenticated
  using (
    donor_id in (select id from public.donor_profiles where user_id = (select auth.uid()))
    or (select private.is_admin())
  );

create policy "donation_records_insert_own" on public.donation_records
  for insert to authenticated
  with check (
    donor_id in (select id from public.donor_profiles where user_id = (select auth.uid()))
  );

-- Hospital & Blood Bank profiles
create policy "hospital_profiles_select_verified_or_owner" on public.hospital_profiles
  for select to anon, authenticated
  using (
    verification_status = 'VERIFIED'
    or (select auth.uid()) = user_id
    or (select private.is_admin())
  );

create policy "hospital_profiles_insert_own" on public.hospital_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "hospital_profiles_update_own_or_admin" on public.hospital_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "blood_bank_profiles_select_verified_or_owner" on public.blood_bank_profiles
  for select to anon, authenticated
  using (
    verification_status = 'VERIFIED'
    or (select auth.uid()) = user_id
    or (select private.is_admin())
  );

create policy "blood_bank_profiles_insert_own" on public.blood_bank_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "blood_bank_profiles_update_own_or_admin" on public.blood_bank_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

-- Blood inventories
create policy "blood_inventories_select_verified_or_owner" on public.blood_inventories
  for select to anon, authenticated
  using (
    hospital_id in (select id from public.hospital_profiles where verification_status = 'VERIFIED' or user_id = (select auth.uid()))
    or blood_bank_id in (select id from public.blood_bank_profiles where verification_status = 'VERIFIED' or user_id = (select auth.uid()))
    or (select private.is_admin())
  );

create policy "blood_inventories_insert_owner" on public.blood_inventories
  for insert to authenticated
  with check (
    hospital_id in (select id from public.hospital_profiles where user_id = (select auth.uid()))
    or blood_bank_id in (select id from public.blood_bank_profiles where user_id = (select auth.uid()))
  );

create policy "blood_inventories_update_owner" on public.blood_inventories
  for update to authenticated
  using (
    hospital_id in (select id from public.hospital_profiles where user_id = (select auth.uid()))
    or blood_bank_id in (select id from public.blood_bank_profiles where user_id = (select auth.uid()))
  )
  with check (
    hospital_id in (select id from public.hospital_profiles where user_id = (select auth.uid()))
    or blood_bank_id in (select id from public.blood_bank_profiles where user_id = (select auth.uid()))
  );

create policy "blood_inventories_delete_owner" on public.blood_inventories
  for delete to authenticated
  using (
    hospital_id in (select id from public.hospital_profiles where user_id = (select auth.uid()))
    or blood_bank_id in (select id from public.blood_bank_profiles where user_id = (select auth.uid()))
  );

-- Blood requests
create policy "blood_requests_select_authenticated" on public.blood_requests
  for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select private.is_admin())
    or status not in ('CANCELLED', 'FULFILLED')
  );

create policy "blood_requests_insert_own" on public.blood_requests
  for insert to authenticated
  with check ((select auth.uid()) = requester_id);

create policy "blood_requests_update_own_or_admin" on public.blood_requests
  for update to authenticated
  using ((select auth.uid()) = requester_id or (select private.is_admin()))
  with check ((select auth.uid()) = requester_id or (select private.is_admin()));

create policy "blood_requests_delete_own_or_admin" on public.blood_requests
  for delete to authenticated
  using ((select auth.uid()) = requester_id or (select private.is_admin()));

-- Request responses
create policy "request_responses_select_parties" on public.request_responses
  for select to authenticated
  using (
    (select auth.uid()) = donor_user_id
    or blood_request_id in (select id from public.blood_requests where requester_id = (select auth.uid()))
    or (select private.is_admin())
  );

create policy "request_responses_insert_donor" on public.request_responses
  for insert to authenticated
  with check ((select auth.uid()) = donor_user_id);

create policy "request_responses_update_donor" on public.request_responses
  for update to authenticated
  using ((select auth.uid()) = donor_user_id)
  with check ((select auth.uid()) = donor_user_id);

-- Connection requests
create policy "connection_requests_select_parties" on public.connection_requests
  for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or donor_id in (select id from public.donor_profiles where user_id = (select auth.uid()))
    or (select private.is_admin())
  );

create policy "connection_requests_update_donor" on public.connection_requests
  for update to authenticated
  using (donor_id in (select id from public.donor_profiles where user_id = (select auth.uid())))
  with check (donor_id in (select id from public.donor_profiles where user_id = (select auth.uid())));

-- Notifications
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 7. RPC Functions (strict permissions, no PII leaked)

-- 7a. Location-aware compatible donor matching (masked output)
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
security definer
set search_path = ''
as $$
  with compat as (
    select private.compatible_donor_groups(p_blood_group) as groups
  )
  select
    dp.id as donor_id,
    dp.display_name,
    dp.blood_group,
    coalesce(d.name, '') as district_name,
    coalesce(c.name, '') as city_name,
    dp.availability_status,
    dp.verification_status,
    round((
      (
        case when upper(dp.blood_group) = upper(p_blood_group) then 50.0 else 35.0 end +
        case
          when nullif(trim(coalesce(p_city_name, '')), '') is not null
               and c.name is not null
               and lower(c.name) = lower(trim(p_city_name)) then 35.0
          when nullif(trim(coalesce(p_district_name, '')), '') is not null
               and d.name is not null
               and lower(d.name) = lower(trim(p_district_name)) then 25.0
          else 10.0
        end +
        case when dp.verification_status = 'VERIFIED' then 10.0 else 0.0 end +
        least(dp.total_donations * 2, 10)::numeric
      ) *
      case upper(coalesce(p_urgency, 'NORMAL'))
        when 'EMERGENCY' then 1.4
        when 'URGENT' then 1.2
        else 1.0
      end
    )::numeric, 1) as match_score,
    (upper(dp.blood_group) = upper(p_blood_group)) as is_exact_match
  from public.donor_profiles dp
  cross join compat
  left join public.districts d on d.id = dp.district_id
  left join public.cities c on c.id = dp.city_id
  where dp.availability_status = 'AVAILABLE'
    and dp.blood_group = any(compat.groups)
  order by match_score desc, dp.total_donations desc, dp.id asc
  limit greatest(1, least(coalesce(p_limit, 20), 50));
$$;
revoke execute on function public.find_matching_donors(text, text, text, text, integer) from public;
grant execute on function public.find_matching_donors(text, text, text, text, integer) to anon, authenticated;

-- 7b. Location-aware compatible blood bank & hospital inventory matching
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
security definer
set search_path = ''
as $$
  with compat as (
    select private.compatible_donor_groups(p_blood_group) as groups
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

-- 7c. Public aggregate statistics for LandingPage (zero PII)
create or replace function public.get_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total_donors', (select count(*) from public.donor_profiles),
    'active_requests', (select count(*) from public.blood_requests where status not in ('FULFILLED', 'CANCELLED')),
    'fulfilled_requests', (select count(*) from public.blood_requests where status = 'FULFILLED'),
    'total_hospitals', (select count(*) from public.hospital_profiles where verification_status = 'VERIFIED'),
    'total_bloodbanks', (select count(*) from public.blood_bank_profiles where verification_status = 'VERIFIED')
  );
$$;
revoke execute on function public.get_public_stats() from public;
grant execute on function public.get_public_stats() to anon, authenticated;

-- 7d. Authenticated donor response to a blood request
create or replace function public.respond_to_blood_request(
  p_request_id bigint,
  p_response_type text,
  p_message text default ''
)
returns public.request_responses
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests;
  v_resp public.request_responses;
  v_donor_name text;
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

  if p_response_type = 'CAN_HELP' then
    if v_req.status = 'SEARCHING' then
      update public.blood_requests
      set status = 'DONOR_CONTACTED', updated_at = now()
      where id = p_request_id;
    end if;

    v_donor_name := v_resp.donor_display_name;
    insert into public.notifications (user_id, title, message, notification_type, link)
    values (
      v_req.requester_id,
      'Donor Responded!',
      format('Donor %s responded to your request for %s blood at %s.', v_donor_name, v_req.blood_group, v_req.hospital_name),
      'RESPONSE_RECEIVED',
      'seeker-dashboard'
    );
  end if;

  return v_resp;
end;
$$;
revoke execute on function public.respond_to_blood_request(bigint, text, text) from public, anon;
grant execute on function public.respond_to_blood_request(bigint, text, text) to authenticated;

-- 7e. Authenticated privacy-preserving connection request to a matched donor
create or replace function public.request_donor_connection(
  p_donor_id bigint,
  p_blood_group text,
  p_message text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_donor public.donor_profiles;
  v_requester_name text;
  v_conn_id bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_donor from public.donor_profiles where id = p_donor_id and availability_status = 'AVAILABLE';
  if not found then
    raise exception 'Available donor not found' using errcode = 'P0002';
  end if;

  if v_donor.user_id = v_uid then
    raise exception 'Cannot request connection to yourself' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.connection_requests
    where requester_id = v_uid
      and donor_id = p_donor_id
      and created_at > now() - interval '12 hours'
  ) then
    raise exception 'You have already sent a connection request to this donor recently' using errcode = '23505';
  end if;

  select private.mask_display_name(first_name, last_name) into v_requester_name
  from public.profiles where id = v_uid;

  insert into public.connection_requests (requester_id, donor_id, blood_group, message)
  values (v_uid, p_donor_id, upper(p_blood_group), nullif(trim(coalesce(p_message, '')), ''))
  returning id into v_conn_id;

  insert into public.notifications (user_id, title, message, notification_type, link)
  values (
    v_donor.user_id,
    'Blood Connection Request',
    format('%s is requesting a %s blood donation connection. Check your donor dashboard for active requests.', coalesce(v_requester_name, 'A blood seeker'), upper(p_blood_group)),
    'MATCH_FOUND',
    'donor-dashboard'
  );

  return v_conn_id;
end;
$$;
revoke execute on function public.request_donor_connection(bigint, text, text) from public, anon;
grant execute on function public.request_donor_connection(bigint, text, text) to authenticated;

-- 7f. Hospital / Blood Bank atomic batch inventory update
create or replace function public.batch_update_inventory(p_items jsonb)
returns setof public.blood_inventories
language plpgsql
security definer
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

-- 7g. Admin Analytics (strictly restricted to ADMIN role)
create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security definer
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

-- 7h. Admin verification approval / rejection
create or replace function public.admin_verify_organization(
  p_org_type text,
  p_org_id bigint,
  p_status text
)
returns jsonb
language plpgsql
security definer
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

  update public.profiles
  set is_verified = (p_status = 'VERIFIED'), updated_at = now()
  where id = v_user_id;

  insert into public.notifications (user_id, title, message, notification_type, link)
  values (
    v_user_id,
    case when p_status = 'VERIFIED' then 'Organization Verified' else 'Verification Update' end,
    format('Your organization %s verification status has been updated to %s.', v_name, p_status),
    'SYSTEM_NOTICE',
    'hospital-dashboard'
  );

  return jsonb_build_object('org_type', p_org_type, 'id', p_org_id, 'name', v_name, 'verification_status', p_status);
end;
$$;
revoke execute on function public.admin_verify_organization(text, bigint, text) from public, anon;
grant execute on function public.admin_verify_organization(text, bigint, text) to authenticated;

-- 8. Enable Realtime on notifications & blood_inventories for live updates
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.blood_inventories;
