# BloomOS API contracts (MVP draft)

The web app should call typed server-side domain services. Route handlers are transport adapters; business rules belong in domain services and must not be duplicated in React components.

Base path: /api/v1

All authenticated routes require a valid Supabase session. Tenant-scoped routes must verify active membership and role on the server, even when RLS is enabled.

## Workspace

### GET /workspace
Returns the current user's available tenants and memberships.

### POST /tenants
Creates a tenant and its default branch using the authenticated create_tenant RPC.

Request:

    {
      "name": "Bloom Studio",
      "slug": "bloom-studio",
      "firstBranchName": "Main branch"
    }

### GET /tenants/:tenantId/overview
Returns summary cards, recent orders, low-stock alerts and sales series for the selected period.

## Products

### GET /tenants/:tenantId/products
Query parameters: search, categoryId, availability, page, pageSize.

### POST /tenants/:tenantId/products
Creates a product. Price and tenant ownership are validated server-side.

### PATCH /tenants/:tenantId/products/:productId
Updates product fields. Historical order snapshots remain unchanged.

## Orders

### GET /tenants/:tenantId/orders
Query parameters: status, from, to, source, branchId, search, page.

### POST /tenants/:tenantId/orders
Creates a staff-entered order. The server recalculates line totals and order total.

### PATCH /tenants/:tenantId/orders/:orderId/status
Request:

    {
      "status": "in_preparation",
      "comment": "Assigned to florist"
    }

The order update and status-history insert must happen in one transaction.

## Inventory

### GET /tenants/:tenantId/inventory
Returns items, computed balances and reorder alerts.

### POST /tenants/:tenantId/inventory/receipts
Records received stock and creates a batch plus a positive movement.

### POST /tenants/:tenantId/inventory/movements
Records a validated stock adjustment, waste, transfer or consumption. Normal clients cannot update or delete movement history.

## Customers

### GET /tenants/:tenantId/customers
Supports search and pagination.

### POST /tenants/:tenantId/customers
Creates a customer. Marketing consent must be explicit and separately recorded.

## Storefront (public)

### GET /store/:slug
Returns only published storefront settings and published/available products.

### POST /store/:slug/orders
Creates a public order after validating availability, price, delivery rules and anti-abuse limits. The client must never be trusted to supply the final total.

## NFC

### GET /t/:publicCode
Resolves an active NFC tag and redirects only to an allowlisted internal BloomOS destination. Record a privacy-minimized scan event asynchronously.

### POST /tenants/:tenantId/nfc-tags
Creates a tag and returns its permanent public URL and QR payload.

### PATCH /tenants/:tenantId/nfc-tags/:tagId
Changes the destination or status without rewriting the physical tag.

## Notifications

Events are emitted after successful database transactions:
- order.created
- order.payment_confirmed
- order.status_changed
- inventory.low_stock
- shift.closed

Telegram and email are adapters subscribed to these events. Failures should be retried and must not roll back the original order transaction.

## API conventions

- UUIDs for entity identifiers.
- ISO 8601 timestamps in UTC.
- Monetary values serialized as decimal strings.
- Standard errors: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 429 rate limited.
- Idempotency keys for public order submission and payment webhooks.
