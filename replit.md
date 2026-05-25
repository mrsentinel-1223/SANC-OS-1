# The SANC Theory

A premium founder operating system for a luxury Gen Z perfume brand — managing sales, inventory, cash flow, and analytics from one cinematic dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/sanc-theory run dev` — run the frontend dashboard
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + Framer Motion + Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all contracts)
- `lib/db/src/schema/` — Drizzle ORM table definitions (sales, customers, products, inventory, transactions)
- `artifacts/api-server/src/routes/` — Express route handlers (sales, customers, products, inventory, transactions, analytics, invoices)
- `artifacts/sanc-theory/src/pages/` — Frontend pages (dashboard, sales, customers, products, inventory, transactions, invoices, analytics)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas for server validation (do not edit)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks + Zod schemas
- Inventory auto-deduction on sale: bottle stock reduced when a sale is recorded
- Transaction ledger auto-populated from sales (Cash stays as cashBalance, UPI/Card/Bank = bankBalance)
- Analytics computed server-side from sales/transaction tables (no separate analytics table)
- Invoices are virtual views over the sales table (no separate invoices table)

## Product

- **Sales Management**: Record sales with customer, perfume, bottle size, quantity, pricing, discounts, payment mode/status
- **Inventory Tracking**: Oil and bottle stock management with low-stock alerts and auto-deduction
- **Cash & Bank**: Balance tracking split by payment mode, pending receivables
- **Analytics Dashboard**: Daily sales trend, top products, bottle performance, payment breakdown, top customers
- **Customer Profiles**: Order history and total spend per customer
- **Invoices**: Auto-generated invoice numbers (SANC-YYMM-XXXX), printable invoice view

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing OpenAPI spec, always run `pnpm --filter @workspace/api-spec run codegen` before using updated types
- After changing DB schema, run `pnpm --filter @workspace/db run push` then `pnpm run typecheck:libs` to rebuild the lib declarations
- Numeric columns from Drizzle return as strings — always wrap with `parseFloat()` before sending in JSON responses
- Express route handlers that use early returns need `: Promise<void>` return type annotation to satisfy TypeScript

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
