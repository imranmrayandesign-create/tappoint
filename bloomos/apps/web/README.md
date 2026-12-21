# BloomOS Web

Next.js dashboard shell for BloomOS. This app lives separately from the existing TapPoint runtime.

## Requirements

- Node.js 20+
- npm
- A Supabase project

## Local development

```bash
cd bloomos/apps/web
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor and apply migrations in order:
   - `bloomos/supabase/migrations/0001_initial_schema.sql`
   - `bloomos/supabase/migrations/0002_create_tenant_rpc.sql`
3. In Authentication settings, configure the site URL and add your local callback URL (for example `http://localhost:3000/auth/callback`) to the allowed redirect URLs.
4. Copy the project URL and publishable/anon key into `.env.local`.
5. Start the app and create an account at `/login`.
6. After email confirmation and sign-in, create your first store at `/onboarding`.

Never put a Supabase `service_role` key in browser environment variables or commit secrets.

## Current state

- Responsive BloomOS dashboard shell with sample/demo metrics and orders.
- Supabase Auth sign-in and sign-up UI, auth callback, and sign-out endpoint.
- Authenticated workspace gate and first-store onboarding.
- Secure `create_tenant` RPC creates tenant, owner membership, first branch and branch access.
- Supabase browser and server client helpers.

Dashboard KPIs and orders are still illustrative demo data. Product, order, inventory and customer workflows are not yet connected.

## Architecture boundary

This is an isolated app under `bloomos/apps/web`. It does not replace or modify the root TapPoint Express application.
