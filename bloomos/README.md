# BloomOS foundation

BloomOS is a multi-tenant SaaS platform for flower shops. This folder is an additive foundation inside the existing TapPoint repository; it does not replace or modify the current TapPoint runtime.

## Architecture decisions

- Frontend: Next.js + React + TypeScript.
- UI: Tailwind CSS + shadcn/ui.
- Backend: modular monolith using Next.js Route Handlers and server-side domain services.
- Database: Supabase PostgreSQL.
- Auth: Supabase Auth.
- Storage: Supabase Storage.
- Background work: queued jobs / scheduled workers (introduced with the automation module).
- Notifications: Telegram Bot API and email adapters.
- Deployment: Railway or Vercel for the app; Supabase for managed PostgreSQL/Auth/Storage.

## Repository layout (target)

    bloomos/
      apps/
        web/                    # Next.js admin, staff app and storefront
      packages/
        ui/                     # shared design system
        domain/                 # business rules and typed entities
        integrations/           # Telegram, payments, delivery, NFC
      supabase/
        migrations/             # ordered SQL migrations
        seed.sql                # local development data (to be added)
      docs/
        database-design.md
        api-contracts.md

## Database setup

1. Create a new Supabase project for BloomOS (do not point this migration at production data).
2. Open SQL Editor or use Supabase CLI.
3. Apply supabase/migrations/0001_initial_schema.sql.
4. Configure the frontend with the Supabase project URL and anon key.
5. Configure server-only services with the service-role key in the deployment secret store. Never expose the service-role key to the browser.
6. Use the public.create_tenant(name, slug, first_branch_name) RPC after a user signs in to create the first store, owner membership and default branch.

Required environment variables for the future web app:

    NEXT_PUBLIC_SUPABASE_URL=
    NEXT_PUBLIC_SUPABASE_ANON_KEY=
    SUPABASE_SERVICE_ROLE_KEY=
    NEXT_PUBLIC_APP_URL=
    TELEGRAM_BOT_TOKEN=

Do not commit real credentials.

## Current migration scope

The initial migration includes tenants, memberships, profiles and branches; customers and product catalog; inventory items, batches and immutable movement ledger; bouquet recipes and recipe components; orders, order items, status history and payments; expenses; NFC tags and scan events; storefront settings; automation rules and execution history; audit log; tenant isolation and baseline role-based RLS.

## Important implementation notes

- The migration is a foundation, not a complete production deployment.
- Apply it to a clean Supabase project first and verify it in staging.
- Public storefront reads, public order creation, payment webhooks and NFC redirects should go through narrowly scoped server endpoints or RPCs. Do not expose the service-role key.
- Inventory changes must be performed through transactional server-side domain services. Do not let clients directly edit historical movement rows.
- Order totals must be recalculated server-side from trusted product prices.
- Add branch-level access checks before enabling multi-branch staff accounts.
- Add automated tests for cross-tenant access before onboarding real stores.
- The current TapPoint app uses Express + SQLite. It remains untouched while BloomOS is developed in its own folder.
