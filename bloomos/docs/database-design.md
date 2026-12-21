# BloomOS database design

## Tenant model

A tenant is one business account. A tenant may own multiple branches. Users join tenants through tenant_members; one user may belong to multiple tenants.

Every business-owned record carries tenant_id. Composite foreign keys such as (branch_id, tenant_id) and (product_id, tenant_id) prevent accidentally linking records from different tenants.

## Main entity groups

| Group | Tables | Purpose |
|---|---|---|
| Identity | profiles, tenants, tenant_members | User identity and business ownership |
| Organization | branches, user_branch_access | Locations and branch assignment |
| CRM | customers | Customer profiles and consent |
| Catalog | product_categories, products | Store products and bouquets |
| Procurement | suppliers, inventory_items, inventory_batches | Stock master data and received batches |
| Stock ledger | inventory_movements | Append-only stock movement history |
| Recipes | bouquet_recipes, recipe_components | Bill of materials for bouquets |
| Orders | orders, order_items, order_status_history | Order lifecycle |
| Payments | payments | Payment provider records |
| Finance | expenses | Operating expenses |
| Connect | nfc_tags, nfc_events, storefront_settings | NFC, QR and public store configuration |
| Automation | automation_rules, automation_runs | Event-driven workflows |
| Governance | audit_logs | Sensitive action history |

## Inventory accounting

inventory_movements is the source of truth for stock changes. Quantities are signed:
- receipt / transfer_in / adjustment_in: positive quantity;
- sale / waste / transfer_out / adjustment_out: negative quantity.

The application must create movement rows inside a database transaction. A later inventory service should lock the relevant batch rows, validate available quantity and update batch remaining quantities atomically. Movement history must not be edited or deleted by normal application users.

## Order lifecycle

An order stores customer and delivery snapshots so the order remains understandable if the customer profile changes later. Order items store product name, price and cost snapshots so historical reporting is not rewritten when catalog prices change.

Allowed statuses:
new → confirmed → in_preparation → ready → out_for_delivery → completed.
Cancellation is available before completion, subject to business rules.

The application should write a row to order_status_history for every status change in the same transaction as the order update.

## Money and quantities

- Money uses numeric(12,2), not floating-point values.
- Inventory quantities use numeric(12,3) to support stems, bunches and fractional units where needed.
- Currency is stored with each order/payment/expense to preserve historical context.
- The tenant default currency is UAH; multi-currency conversion is not part of MVP.

## RLS and authorization

The migration provides:
- profile access limited to the signed-in user;
- tenant reads limited to active members;
- tenant-scoped table policies using is_tenant_member(tenant_id);
- manager/admin/owner policies for general management;
- florist permissions for order operations and stock movement inserts;
- accountant permissions for finance;
- owner/admin-only branch administration;
- server-only writes for automation runs, NFC scan events and audit logs.

Trusted server workflows may use the Supabase service-role key, which bypasses RLS. That key must only exist in server-side secret storage.

### Known next security tasks

1. Add branch-level RLS using user_branch_access.
2. Tighten role permissions per operation after UI flows are finalized.
3. Add controlled public storefront views/RPCs.
4. Add a safe payment webhook handler with signature verification and idempotency.
5. Add rate limits and audit coverage for privileged actions.
6. Add automated tenant-isolation tests.

## Tenant onboarding

The create_tenant RPC:
1. requires an authenticated user;
2. validates the store name and URL slug;
3. creates the tenant;
4. creates the caller's owner membership;
5. creates a default branch.

Tenant creation should be called from a server action after signup, not exposed as an unrestricted anonymous operation.
