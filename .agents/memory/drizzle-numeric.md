---
name: Drizzle numeric columns
description: Drizzle ORM returns numeric/decimal columns as strings — always parseFloat before JSON
---

Numeric columns declared as `numeric(...)` in Drizzle ORM return as JavaScript strings, not numbers.

**Why:** Drizzle uses the `pg` driver which returns numeric/decimal as strings to avoid floating point precision loss.

**How to apply:** In every route handler, wrap numeric fields before sending JSON:
```ts
parseFloat(String(value))
```
This applies to: `costPrice`, `quantityRemaining`, `sellingPrice`, `finalAmount`, `discount`, `totalSpent`, `costPerUnit`, etc.
