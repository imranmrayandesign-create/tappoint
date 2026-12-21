# Products module

The products page reads and writes the authenticated tenant's `public.products` rows through the Supabase server client. Row-level security remains enabled; every query is additionally scoped by the active membership's `tenant_id`.

Implemented:
- Live catalog list and counts
- Product creation with name, UAH price, optional SKU and description
- Product deletion
- Validation and user-facing success/error messages

Products are created as available and unpublished by default. Category assignment, image uploads, editing, and inventory linkage are follow-up work.
