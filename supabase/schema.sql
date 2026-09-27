-- =========================================================================
-- FitnessCh — Supabase schema
-- Run this once against a fresh Supabase project (SQL Editor, or via the
-- Supabase CLI: supabase db push / psql -f schema.sql).
-- =========================================================================

-- ---------------------------------------------------------------------
-- 1. PROFILES
-- One row per auth.users row. Created automatically on signup via the
-- handle_new_user() trigger below. role/status distinguish the 4 kinds
-- of user described in the app: customer, trainer, gym, admin.
-- ---------------------------------------------------------------------
create type public.user_role as enum ('customer', 'trainer', 'gym', 'admin');
create type public.account_status as enum ('active', 'pending', 'rejected');

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null,
  role        public.user_role not null default 'customer',
  -- only meaningful for trainer/gym roles; customers & admins are always 'active'
  status      public.account_status not null default 'active',
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- SECURITY DEFINER helper for "is the current user an admin?" checks used
-- by policies below. A plain `exists (select 1 from public.profiles ...)`
-- inline in a policy on profiles (or on any table whose policy this helper
-- replaces) re-triggers profiles' own RLS policies on evaluation, which
-- causes "infinite recursion detected in policy for relation profiles" —
-- this hit *every* read that had to evaluate the admin branch, including
-- anonymous browsing of gyms/trainers, since Postgres ORs together all
-- applicable SELECT policies. A SECURITY DEFINER function bypasses RLS
-- internally, breaking the recursion.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create policy "profiles: read own row"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: admins read all"
  on public.profiles for select
  using (public.is_admin());

create policy "profiles: update own row"
  on public.profiles for update
  using (auth.uid() = id);

create policy "profiles: admins update all"
  on public.profiles for update
  using (public.is_admin());

-- Auto-create a profile row whenever someone signs up via Supabase Auth.
-- `role` and `name` are passed in through the signUp() call's
-- `options.data` (see src/app/register/actions.ts).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.email),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'customer'),
    -- plpgsql resolves this CASE as plain `text`; Postgres won't implicitly
    -- cast a known `text` value into the account_status enum on insert, so
    -- the cast must be explicit (unlike an inline unknown-typed literal).
    (case
      when coalesce(new.raw_user_meta_data->>'role', 'customer') in ('trainer','gym') then 'pending'
      else 'active'
    end)::public.account_status
  );

  -- Auto-confirm the email so the "Confirm email" setting (Authentication >
  -- Sign In / Providers > Email in the dashboard), if left on, never blocks
  -- a fresh signup from logging in — GoTrue's password grant only checks
  -- email_confirmed_at IS NOT NULL.
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = new.id;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ---------------------------------------------------------------------
-- 2. GYMS
-- Public rows (status = 'active') are visible to everyone. A gym owner's
-- own row is visible/editable regardless of status so they can see their
-- pending application. Admin-created gyms have owner_id = null.
-- ---------------------------------------------------------------------
create table public.gyms (
  id                    uuid primary key default gen_random_uuid(),
  owner_id              uuid references public.profiles(id) on delete set null unique,
  name                  text not null,
  location              text not null,
  founded               int,
  tags                  text[] not null default '{}',
  description           text not null default '',
  photo_url             text,
  lat                   numeric not null default 4.1755,
  lng                   numeric not null default 73.5093,
  status                public.account_status not null default 'active',
  -- verification documents, only present for self-registered gym owners
  business_cert_url     text,
  business_cert_name    text,
  owner_id_card_url     text,
  owner_id_card_name    text,
  created_at            timestamptz not null default now()
);

alter table public.gyms enable row level security;

create policy "gyms: public reads active gyms"
  on public.gyms for select
  using (status = 'active');

create policy "gyms: owner reads own row"
  on public.gyms for select
  using (auth.uid() = owner_id);

create policy "gyms: admins read all"
  on public.gyms for select
  using (public.is_admin());

create policy "gyms: owner applies (insert own row once)"
  on public.gyms for insert
  with check (auth.uid() = owner_id);

create policy "gyms: admins insert any"
  on public.gyms for insert
  with check (public.is_admin());

create policy "gyms: owner updates own row"
  on public.gyms for update
  using (auth.uid() = owner_id);

create policy "gyms: admins update all"
  on public.gyms for update
  using (public.is_admin());

create policy "gyms: admins delete"
  on public.gyms for delete
  using (public.is_admin());


-- ---------------------------------------------------------------------
-- 3. TRAINERS
-- Same pending/active/rejected pattern as gyms. `schedule` is a jsonb
-- array of {day, start, end} matching the shape used client-side, e.g.
-- [{"day":"Monday","start":"06:00","end":"07:00"}].
-- ---------------------------------------------------------------------
create table public.trainers (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references public.profiles(id) on delete set null unique,
  gym_id        uuid references public.gyms(id) on delete set null,
  name          text not null,
  specialties   text[] not null default '{}',
  rate          numeric not null default 0,
  bio           text not null default '',
  diet          text not null default '',
  workout_plan  text not null default '',
  meal_plan     text not null default '',
  photo_url     text,
  schedule      jsonb not null default '[]',
  status        public.account_status not null default 'active',
  -- verification document, only present for self-registered trainers
  cert_url      text,
  cert_name     text,
  created_at    timestamptz not null default now()
);

alter table public.trainers enable row level security;

create policy "trainers: public reads active trainers"
  on public.trainers for select
  using (status = 'active');

create policy "trainers: owner reads own row"
  on public.trainers for select
  using (auth.uid() = owner_id);

create policy "trainers: admins read all"
  on public.trainers for select
  using (public.is_admin());

create policy "trainers: owner applies (insert own row once)"
  on public.trainers for insert
  with check (auth.uid() = owner_id);

create policy "trainers: admins insert any"
  on public.trainers for insert
  with check (public.is_admin());

create policy "trainers: owner updates own row"
  on public.trainers for update
  using (auth.uid() = owner_id);

create policy "trainers: admins update all"
  on public.trainers for update
  using (public.is_admin());

create policy "trainers: admins delete"
  on public.trainers for delete
  using (public.is_admin());


-- ---------------------------------------------------------------------
-- 4. BOOKINGS
-- booking_date is the real calendar date (used by the trainer calendar
-- view); day/start/end mirror the trainer's recurring weekly schedule
-- entry that was booked, kept for display convenience.
-- ---------------------------------------------------------------------
create table public.bookings (
  id              uuid primary key default gen_random_uuid(),
  trainer_id      uuid not null references public.trainers(id) on delete cascade,
  gym_id          uuid references public.gyms(id) on delete set null,
  customer_id     uuid references public.profiles(id) on delete set null,
  client_name     text not null,
  client_contact  text not null,
  note            text not null default '',
  day             text not null,          -- e.g. 'Monday'
  start_time      text not null,          -- e.g. '06:00'
  end_time        text not null,          -- e.g. '07:00'
  booking_date    date not null,          -- next real occurrence of `day`
  created_at      timestamptz not null default now()
);

alter table public.bookings enable row level security;

create policy "bookings: signed-in users can book"
  on public.bookings for insert
  with check (auth.uid() is not null);

create policy "bookings: customer reads own bookings"
  on public.bookings for select
  using (auth.uid() = customer_id);

create policy "bookings: trainer reads bookings against them"
  on public.bookings for select
  using (exists (select 1 from public.trainers t where t.id = trainer_id and t.owner_id = auth.uid()));

create policy "bookings: admins read all"
  on public.bookings for select
  using (public.is_admin());

create policy "bookings: gym reads bookings at their gym"
  on public.bookings for select
  using (
    exists (
      select 1 from public.gyms g
      where g.id = bookings.gym_id and g.owner_id = auth.uid()
    )
  );

create policy "bookings: admins delete (cancel)"
  on public.bookings for delete
  using (public.is_admin());

create policy "bookings: trainer cancels own booking"
  on public.bookings for delete
  using (exists (select 1 from public.trainers t where t.id = trainer_id and t.owner_id = auth.uid()));

-- Prevent double-booking the same trainer/day/time slot.
create unique index bookings_no_double_book
  on public.bookings (trainer_id, day, start_time);

-- Public-safe view: which slots are taken, with no customer PII. The
-- underlying `bookings` table intentionally has no public SELECT policy
-- (it holds client name/contact), so trainer profile pages read from
-- this view instead to render "Open" vs "Booked" on the schedule.
create view public.trainer_booked_slots
  with (security_invoker = false) as
  select trainer_id, day, start_time, booking_date
  from public.bookings;

grant select on public.trainer_booked_slots to anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. STORAGE — verification documents (trainer certs, gym business
-- certs, owner ID cards). One bucket, path convention:
--   {user_id}/cert.<ext>
--   {user_id}/business-cert.<ext>
--   {user_id}/owner-id.<ext>
-- Uploads are private by default; only the uploading user and admins can
-- read them (matches "admin reviews the documents" requirement).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('verification-docs', 'verification-docs', false)
on conflict (id) do nothing;

create policy "verification-docs: owner uploads to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "verification-docs: owner reads own files"
  on storage.objects for select
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "verification-docs: admins read all"
  on storage.objects for select
  using (
    bucket_id = 'verification-docs'
    and public.is_admin()
  );

-- Gym/trainer public photos (headshots, gym photos) — separate public bucket.
insert into storage.buckets (id, name, public)
values ('public-photos', 'public-photos', true)
on conflict (id) do nothing;

create policy "public-photos: anyone can read"
  on storage.objects for select
  using (bucket_id = 'public-photos');

create policy "public-photos: owner uploads to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'public-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ---------------------------------------------------------------------
-- 6. SEED: promote a user to admin manually after they sign up once,
-- e.g.:
--   update public.profiles set role = 'admin', status = 'active'
--   where email = 'you@example.com';
-- There is no self-serve admin registration — this is intentional.
-- ---------------------------------------------------------------------
