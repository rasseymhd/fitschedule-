# FitnessCh — Next.js + Supabase

A gym/trainer booking marketplace with four account types (customer, trainer,
gym, admin), converted from an earlier single-file HTML prototype into a
real Next.js 14 (App Router) app backed by Supabase (Postgres + Auth +
Storage), ready to deploy on Vercel.

## What's included

- `supabase/schema.sql` — full database schema: `profiles`, `gyms`,
  `trainers`, `bookings` tables, Row Level Security policies for all four
  roles, an auto-profile-creation trigger, a private Storage bucket for
  verification documents, a public bucket for photos, and a public-safe view
  exposing only slot availability (no customer contact info).
- `supabase/seed.sql` — optional demo data (3 gyms, 3 trainers) matching the
  original prototype.
- `src/app` — all pages (App Router): home, gyms, trainers, trainer profile +
  booking, login, register, pending-status, admin console, trainer
  dashboard, gym dashboard.
- `src/lib/actions.ts` — Server Actions for every mutation (bookings, admin
  approve/reject, profile/plan/gym saves).
- `src/components` — Nav, toast system, Google Maps components (gyms map +
  location picker), booking form, trainer calendar, dashboard forms.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL Editor and run `supabase/schema.sql`, then (optionally)
   `supabase/seed.sql`.
3. Under **Authentication → Providers → Email**, for local testing it's
   simplest to **disable "Confirm email"** so new accounts get a session
   immediately on sign-up. If you leave confirmation on, a newly registered
   trainer/gym will be told to check their email — but note the current
   register flow uploads verification documents and inserts the
   trainer/gym row *immediately after signUp()*, which requires an active
   session. With email confirmation left on, that insert is deferred to
   never happen automatically; you'd need to add a "finish application"
   step after first login to fully support that path. This is called out
   as a known limitation below.
4. Copy your project URL and anon key from **Project Settings → API**.

### Promote a user to admin

There's no self-serve admin signup. Register a normal account, then in the
SQL Editor:

```sql
update public.profiles
set role = 'admin', status = 'active'
where email = 'you@example.com';
```

## 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...
```

Newer Supabase projects label this key "publishable" instead of "anon" in
the dashboard. If that's what your project's **Settings → API** page shows,
set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` instead — the app accepts either
name. Setting neither (e.g. missing/misnamed env vars on Vercel) surfaces as
a `Your project's URL and Key are required` error on every page at runtime.

The Google Maps key needs the **Maps JavaScript API** enabled in Google
Cloud Console. If you omit the key, the app still works — the gyms map
shows a placeholder message and the location picker falls back to plain
latitude/longitude number inputs.

## 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 4. Deploy to Vercel

1. Push this project to a Git repo.
2. Import it into Vercel.
3. Add the same three environment variables from `.env.local` in the
   Vercel project's **Settings → Environment Variables**.
4. Deploy. No other configuration is needed — this is a standard Next.js
   App Router project.

## How the four roles work

- **Customer** — the default role. Can browse gyms/trainers and book open
  slots (no admin approval needed).
- **Trainer** — registers with specialties/rate/bio and a required
  certificate upload. Account status is `pending` until an admin approves
  it from `/admin`. Once active, `/dashboard/trainer` unlocks: edit
  profile/schedule, edit workout & meal plans (shown publicly on the
  trainer's profile), and a calendar showing booked/open slots per day.
- **Gym** — registers with gym name/location and required business
  certificate + owner ID card uploads. Same pending → admin-approval flow.
  Once active, `/dashboard/gym` unlocks editing the gym's public listing,
  including a click-to-pin Google Maps location picker.
- **Admin** — reviews pending trainer/gym applications at `/admin`,
  including signed-URL previews of uploaded documents (the bucket is
  private; the app generates a short-lived signed URL server-side to show
  them), and approves or rejects each one.

## Known simplifications vs. a production system

I converted this from a single-file client-only prototype under real scope
constraints, and I was not able to `npm install`/`npm run build` in the
sandbox that produced this code (no package-registry network access there),
so **please run a build locally before deploying** — I verified imports,
exports, and the Google Maps API usage by hand against the library source,
but that's not a substitute for an actual compile.

Other things intentionally left simpler than the original vanilla-JS
prototype, or than a production system would want:

- **Admin console** only covers the verification queue (approve/reject).
  It does not port the original prototype's full gym/trainer CRUD tables
  or booking-cancellation UI — those would be a reasonable next addition,
  following the same Server Action pattern already in `src/lib/actions.ts`.
- **Registration + email confirmation**: see the note in step 1 above. The
  simplest fix for production is to keep email confirmation on and add a
  "complete your application" page the user lands on after confirming and
  logging in for the first time, which then does the file upload + row
  insert (both need an active session).
- **Trainer/gym photos** are pasted URLs, not uploads (only verification
  documents go through Supabase Storage). Wiring photo uploads into the
  existing `public-photos` bucket would follow the same pattern as the
  verification-doc uploads in `src/app/register/page.tsx`.
- The booking model mirrors the original prototype's simplification: a
  schedule slot (e.g. "Monday 6–7am") is a *recurring weekly lock* — once
  booked, that weekday/time is taken indefinitely rather than per-instance.
  `bookings.booking_date` records the next real calendar occurrence at
  booking time, which is what the trainer calendar plots.
- TypeScript types in `src/lib/types.ts` are hand-written and minimal. Once
  your schema is live, running `supabase gen types typescript` and
  replacing this file will give you full type-safety on every query.
