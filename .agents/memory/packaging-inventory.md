---
name: Packaging inventory
description: How packaging stock deduction works — client-side, no server endpoint
---

`packagingItemsTable` holds boxes, potlis, bags etc. Stock is deducted via:
```ts
updatePackaging.mutate({ id, data: { stockQuantity: currentStock - deductQty } })
```
This is done client-side in new-sale.tsx after all sales are created. There is no dedicated "deduct" endpoint.

**Why:** Kept the API simple — full replacement value is idiomatic for PATCH. Client reads current stock from `useListPackaging()` and calculates new value.

**How to apply:** If a server-side deduction endpoint is ever needed, add POST `/inventory/packaging/deduct` with `{ itemId, quantity }` body.
