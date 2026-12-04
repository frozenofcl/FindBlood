-- Fix guard trigger role detection inside SECURITY DEFINER functions:
-- Inside SECURITY DEFINER triggers, current_user is the function owner (postgres),
-- while PostgREST sets the GUC `role` to 'anon' or 'authenticated'.

create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();

  if (current_setting('role', true) in ('anon', 'authenticated') or auth.uid() is not null)
     and pg_trigger_depth() = 0
     and not (select private.is_admin()) then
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

  if (current_setting('role', true) in ('anon', 'authenticated') or auth.uid() is not null)
     and pg_trigger_depth() = 0
     and not (select private.is_admin()) then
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

create or replace function private.guard_org_profile_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();

  if (current_setting('role', true) in ('anon', 'authenticated') or auth.uid() is not null)
     and pg_trigger_depth() = 0
     and not (select private.is_admin()) then
    if tg_op = 'INSERT' then
      new.verification_status := 'PENDING';
    elsif new.verification_status is distinct from old.verification_status then
      raise exception 'Only administrators can verify or reject organizations' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;
