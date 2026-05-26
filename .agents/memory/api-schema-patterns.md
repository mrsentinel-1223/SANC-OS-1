---
name: API schema patterns
description: Critical constraints for Express routes and DB inserts in this project
---

## contactNumber NOT NULL constraint
Both `sales` and `customers` DB tables have `contact_number NOT NULL`. Always use:
```ts
contactNumber: body.contactNumber ?? ""
```
on insert, or you'll get a 500.

## Express route handlers with early returns
Any handler that uses `if (!x) { res.json(); return; }` must be typed:
```ts
router.patch("/path/:id", async (req, res): Promise<void> => {
```
Otherwise TypeScript complains about unreachable code.

## Auto-create customer on sale
The sales POST route now auto-resolves or creates a customer by name (case-insensitive ilike match). No need to pass customerId from the frontend — just customerName.
