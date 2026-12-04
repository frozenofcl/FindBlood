-- FindBlood Tamil Nadu: Strict Least-Privilege Table Grants & Clean Anon RLS Policies

-- 1. Strip Supabase's default permissive table grants from anon/authenticated/public
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;

-- 2. Re-grant exact minimum required privileges
grant select on
  public.countries,
  public.states,
  public.districts,
  public.cities,
  public.donor_directory,
  public.platform_stats
to anon, authenticated;

grant select on
  public.hospital_profiles,
  public.blood_bank_profiles,
  public.blood_inventories
to anon;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.donor_profiles to authenticated;
grant select, insert on public.donation_records to authenticated;
grant select, insert, update on public.hospital_profiles, public.blood_bank_profiles to authenticated;
grant select, insert, update, delete on public.blood_inventories to authenticated;
grant select, insert, update, delete on public.blood_requests to authenticated;
grant select, insert, update on public.request_responses to authenticated;
grant select, insert, update on public.connection_requests to authenticated;
grant select, update on public.notifications to authenticated;

grant usage on all sequences in schema public to authenticated;

-- 3. Restrict existing admin-checking SELECT policies to authenticated only, and add pure anon SELECT policies
alter policy "hospital_profiles_select_verified_or_owner"
  on public.hospital_profiles
  to authenticated;

create policy "hospital_profiles_select_verified_anon"
  on public.hospital_profiles
  for select to anon
  using (verification_status = 'VERIFIED');

alter policy "blood_bank_profiles_select_verified_or_owner"
  on public.blood_bank_profiles
  to authenticated;

create policy "blood_bank_profiles_select_verified_anon"
  on public.blood_bank_profiles
  for select to anon
  using (verification_status = 'VERIFIED');

alter policy "blood_inventories_select_verified_or_owner"
  on public.blood_inventories
  to authenticated;

create policy "blood_inventories_select_verified_anon"
  on public.blood_inventories
  for select to anon
  using (
    hospital_id in (select id from public.hospital_profiles where verification_status = 'VERIFIED')
    or blood_bank_id in (select id from public.blood_bank_profiles where verification_status = 'VERIFIED')
  );
