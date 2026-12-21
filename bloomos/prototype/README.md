# BloomOS interactive prototype

A standalone browser demo of the BloomOS flower-shop workspace.

## Run it
1. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
2. No Node.js, server, Supabase account or API keys are required.
3. The demo opens with sample flower-shop data.
4. Add, edit and delete products; create orders and customers; adjust stock; add bouquet recipes.
5. Changes are stored in this browser's localStorage.

## Reset the demo
Open browser developer tools → Application/Storage → Local Storage and delete the key `bloomos_demo_db`, then refresh. The original sample data will be restored.

## What's interactive
- Overview dashboard with sample KPIs, recent orders and low-stock warnings
- Orders: create orders and update their statuses
- Products: create, edit and delete catalog items
- Customers: add and remove CRM records
- Inventory: receive stock and adjust quantities/minimum levels
- Bouquet recipes: add recipe cards and view estimated margin
- Finance: basic summary based on demo orders and stock
- NFC & QR: concept cards explaining the planned tag types

## Important
This is a UX/product prototype only. It uses fictional sample data saved locally in one browser. It does not connect to Supabase, send notifications, process payments, write NFC tags, or sync data between devices. The production app remains in `apps/web`.
