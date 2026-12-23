# StubbX

StubbX connects farmers, agricultural machine owners, and biogas plants through two local marketplaces: crop-residue trading and farm-equipment rentals.

## Repository structure

- \`apps/web\` — responsive Next.js web application
- \`apps/mobile\` — Expo / React Native application
- \`packages/shared\` — shared role and domain types
- \`supabase/migrations\` — PostgreSQL schema and row-level security

## Prerequisites

- Node.js 20 or later
- npm 10 or later
- A Supabase project

## Local environment

Copy the root \`.env.example\` values into these local files. Do not commit them:

- \`apps/web/.env.local\`
- \`apps/mobile/.env\`

Use the project's **publishable** key in browser and mobile applications. Never expose a secret or service-role key in client code.

On Windows PowerShell, if the execution policy blocks \`npm.ps1\`, use \`npm.cmd\` for the commands below.

## Run the web application

From the repository root:

\`\`\`bash
npm install
npm run dev:web
\`\`\`

Open [http://localhost:3000](http://localhost:3000).

## Run the mobile application

From the repository root:

\`\`\`bash
npm run dev:mobile
\`\`\`

Then open the project in Expo Go or an Android/iOS simulator.

## Authentication

StubbX uses Supabase Phone Auth with a 6-digit SMS OTP. The web and mobile clients support login and account creation for three roles:

- \`farmer\`
- \`machine_owner\`
- \`biogas_buyer\`

For development, configure Supabase **Test Phone Numbers and OTPs** with a fixed code and a future expiry date. Use the full country code without a plus sign in the dashboard entry (for example, \`91XXXXXXXXXX=123456\`). The app sends phone numbers in E.164 format, for example \`+91XXXXXXXXXX\`.

A test number bypasses real SMS delivery. Remove test numbers before production. For real OTP delivery, configure a supported SMS provider and follow applicable Indian TRAI DLT requirements. Configure rate limits and CAPTCHA before opening sign-up to the public.

## Marketplace workflows currently implemented

### Farmer
- Create and publish straw listings with crop, quantity, price, and pickup location
- View and pause or reactivate own listings
- Review purchase requests and accept, decline, mark ready for pickup, or complete an order

### Machine owner
- Publish machinery listings with machine type, location, and hourly/daily rates
- Pause or reactivate equipment listings
- Review booking requests, accept or decline, start rentals, and mark them completed

### Biogas plant / buyer
- Browse active straw listings
- Search by crop, district, or state
- Send purchase requests and track order status
- Browse available machinery and request a booking

### Shared
- Role-based workspace navigation
- Profile details (web)
- Notifications area (web)
- Authenticated access backed by Supabase Row Level Security

## Database

The initial schema contains nine public tables:

- \`profiles\`
- \`farmer_details\`
- \`machine_details\`
- \`buyer_details\`
- \`straw_listings\`
- \`machine_listings\`
- \`straw_orders\`
- \`machine_bookings\`
- \`notifications\`

The migration enables RLS and defines owner/role-scoped policies. Apply \`supabase/migrations/0001_initial_schema.sql\` only to a project where these tables do not already exist.

## Still to build before production

Payments and settlements, identity/business verification, delivery and logistics coordination, dispute handling, admin moderation, richer notification delivery, production SMS configuration, abuse controls, accessibility review, and end-to-end testing are not yet production-complete. Marketplace requests currently record intent and status; they do not charge or settle money.
