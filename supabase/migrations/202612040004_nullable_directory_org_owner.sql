-- Allow pre-seeded verified hospital/blood bank directory listings without backdoor auth users
alter table public.hospital_profiles alter column user_id drop not null;
alter table public.blood_bank_profiles alter column user_id drop not null;
