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

## Development

```bash
npm install
npm run dev:web
```

Run the mobile app with `npm run dev:mobile`.

## Supabase setup

1. Create a Supabase project.
2. Copy `.env.example` to the relevant app-local environment file.
3. Set the public Supabase URL and publishable/anon key.
4. Apply the SQL migration in `supabase/migrations`.
5. Configure phone authentication and an SMS provider before testing real OTP delivery.

Never put a Supabase service-role key in a client app.

## Product roles

- `farmer` — lists crop residue and manages sales
- `machine_owner` — lists agricultural equipment and manages rental requests
- `biogas_buyer` — discovers straw and places purchase requests

## Status

This repository is the initial development scaffold. The dashboards, OTP onboarding, marketplace workflows, payments, identity verification, logistics, moderation, and production deployment still need implementation and testing.