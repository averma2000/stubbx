# StubbX

StubbX connects farmers, agricultural machine owners, and biogas buyers through two marketplaces: crop-residue trading and farm-equipment rentals.

## Repository structure

- `apps/web` — responsive Next.js web app
- `apps/mobile` — Expo / React Native app
- `packages/shared` — shared role and domain types
- `supabase/migrations` — PostgreSQL schema and row-level security

## Prerequisites

- Node.js 20 or later
- npm 10 or later
- A Supabase project

## Local environment

Copy the root `.env.example` values into these local files (do not commit either file):

- `apps/web/.env.local` — set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `apps/mobile/.env` — set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Use the project's **publishable** key. Never use a secret or service-role key in browser or mobile code.

## Development

```bash
npm install
npm run dev:web
```

Run the mobile app with `npm run dev:mobile`.

## Supabase setup

1. Create a Supabase project.
2. Apply `supabase/migrations/0001_initial_schema.sql` to the project if the schema has not already been created.
3. Enable Phone sign-in in Authentication → Sign In / Providers.
4. Configure a supported SMS provider before requesting real OTPs.
5. For Indian phone numbers, use E.164 format (`+91XXXXXXXXXX`) and follow applicable TRAI DLT requirements.

The migration enables RLS on all nine public application tables. It creates user-scoped profile/detail policies and role-checked marketplace policies.

## Product roles

- `farmer` — lists crop residue and manages sales
- `machine_owner` — lists agricultural equipment and manages rental requests
- `biogas_buyer` — discovers straw and places purchase requests

## Current implementation

- Web and mobile role selection and phone OTP screens
- Supabase browser and mobile client helpers
- Authenticated dashboard shells
- Initial marketplace database schema and RLS

Marketplace listing CRUD, order and booking workflows, payments, identity verification, logistics, moderation, and production deployment still require implementation and testing.
