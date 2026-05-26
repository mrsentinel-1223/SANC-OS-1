---
name: LowStockAlerts structure
description: The LowStockAlerts API response is an object, not a flat array
---

`useGetLowStockAlerts()` returns `LowStockAlerts` which is:
```ts
{ oils: OilInventory[]; bottles: BottleInventory[] }
```
NOT a flat array. Treat it as two separate arrays.

**How to apply:** Use `lowStockAlerts?.oils` and `lowStockAlerts?.bottles` separately. Do NOT call `.length`, `.slice`, or `.map` directly on `lowStockAlerts`.
