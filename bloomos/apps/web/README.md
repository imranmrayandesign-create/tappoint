# BloomOS Web

Next.js dashboard shell for BloomOS. This app lives separately from the existing TapPoint runtime.

## Requirements

- Node.js 20+
- npm
- A Supabase project for authentication and live data (not yet connected)

## Local development

```bash
cd bloomos/apps/web
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` before using the Supabase client helpers.

## Current state

- Responsive BloomOS dashboard shell with sample/demo metrics.
- Navigation interactions and responsive mobile sidebar.
- Supabase browser and server client helpers.
- No real tenant data, authentication flow, order mutations, or payment processing is connected yet.

All figures and orders currently shown in the UI are illustrative demo data. Do not use them for business decisions.

## Architecture boundary

This is an isolated app under `bloomos/apps/web`. It does not replace or modify the root TapPoint Express application.
