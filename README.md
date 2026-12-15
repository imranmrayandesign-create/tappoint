# TapPoint — NFC / QR ordering platform MVP

Mobile-first multi-venue web app. Each venue has a public page, menu, ordering flow, table-specific NFC/QR links and a private admin workspace.

## Stack
- Node.js 20+
- Express
- SQLite (better-sqlite3)
- Server-side sessions
- QR code generation
- Vanilla JavaScript, HTML and CSS

## Run locally
```bash
npm install
cp .env.example .env
npm start
```
Open `http://localhost:3000/admin`.

Demo account (created on first run):
- Email: `demo@tappoint.app`
- Password: `demo1234`

You can also register a new venue from the login screen.

## MVP features
- Multi-venue accounts and venue-scoped data
- Venue dashboard and order management
- Menu categories and product management
- Unique table links for NFC tags
- QR code generation for each table
- Public venue page with menu and cart
- Call staff and request bill
- Customer reviews
- Venue profile and feature toggles

## NFC setup
1. Deploy the app to a public HTTPS domain.
2. Sign in to the venue admin and create a table/tag.
3. Copy the unique URL generated for that table.
4. Write the URL to an NFC tag as an NDEF URI record (for example, using NFC Tools).
5. Use the generated QR as a fallback.

## Environment
See `.env.example`. Set a strong `SESSION_SECRET`, a public `BASE_URL`, and `PORT` in deployment.

## Important limitations
This is an MVP codebase, not a hardened commercial SaaS. Before real customer use:
- Replace demo credentials and seed account.
- Add rate limits, CSRF protection, password reset and email verification.
- Configure persistent database storage and backups. SQLite data can be lost on hosts with ephemeral filesystems.
- Add owner notifications (Telegram/email), realtime order updates and payment integration.
- Add privacy policy, terms and data retention rules.
- Test end-to-end on real iOS/Android devices and NFC tags.
- Security-test every venue-scoped endpoint.

## UI
Minimal monochrome interface with restrained semantic colors for operational statuses. Customer and admin experiences are responsive and mobile-first.
