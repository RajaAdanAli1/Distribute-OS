# Work Done — DistributeOS Purchase & Principal Panel

**Date:** 16 Jul 2026  
**Commit:** `995d792` — Update project structure and dependencies for DistributeOS management panel  
**Scope:** Module 10 · Layer 3 Mockup M07 — rebuild HTML mockup as a Next.js App Router panel

---

## Summary

Converted the static HTML mockup into a working **Next.js 15 + Prisma + PostgreSQL** Purchase & Principal Management panel with APIs, UI screens, auth headers, money helpers, and optional BullMQ jobs.

---

## Stack & project setup

- Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- Prisma 5 + PostgreSQL (Supabase-ready via `DATABASE_URL`)
- Zod validation, BullMQ + ioredis (optional jobs)
- Scripts: `db:generate`, `db:migrate`, `db:seed`, `db:studio`
- Homepage redirects to `/purchase/pricelist`
- Reference mockups copied to `public/`:
  - `distributeos-purchase-principal-panel-v1.html`
  - `mockup.html`
- `.env.example` and README API contracts / setup docs

---

## Database (`prisma/`)

- Full Prisma schema for purchase/principal domain:
  - SKUs, principals, suppliers, price lists
  - purchase orders + lines, GRN matching
  - principal ledger, scheme claims
  - soft-delete (`isDeleted` / `deletedAt`) and `tenantId` on models
- Seed script (`prisma/seed.ts`) for demo tenant data
- Money stored as **integer paisa** (PKR), not floats

---

## Domain libraries (`src/lib/`)

| File | Purpose |
|------|---------|
| `prisma.ts` | Prisma client singleton |
| `auth.ts` | Header-based tenant/role auth (`x-tenant-id`, `x-role`) + `AUTH_BYPASS` |
| `roles.ts` | App role constants |
| `api.ts` / `client-api.ts` | Standard `{ data, error, message }` API helpers |
| `money.ts` | Paisa formatting / conversion |
| `jobs/queue.ts` | BullMQ queue wiring |
| `purchase/price.ts` | Active price list logic |
| `purchase/lifecycle.ts` | PO status transitions |
| `purchase/match.ts` | GRN 3-way match |
| `purchase/claims.ts` | Scheme claim eligibility / creation |
| `utils.ts` | `cn()` and small helpers |

---

## API routes (`src/app/api/purchase/`)

| Endpoint | What it does |
|----------|----------------|
| `POST/GET` `/pricelist` | Create / list price lists |
| `GET` `/pricelist/active` | Active price for SKU + principal |
| `POST/GET` `/orders` | Create / list purchase orders |
| `PATCH` `/orders/[id]/status` | Advance PO lifecycle |
| `POST/GET` `/grn-match` | Run / list GRN 3-way matches |
| `GET` `/principals` | List principals |
| `GET` `/principals/[id]/ledger` | Principal ledger + balances |
| `GET` `/claims/eligible` | Eligible claim lines |
| `POST/GET` `/claims` | Create / list scheme claims |
| `GET` `/suppliers/scorecard` | Supplier scorecard by period |

Golden rules applied: **tenantId** on queries, **paisa integers**, **soft-delete**, slow work offloaded to jobs where configured.

---

## UI screens (`src/app/(dashboard)/purchase/`)

1. **Price List** — `/purchase/pricelist`
2. **Purchase Orders** — `/purchase/orders`
3. **GRN Matching** — `/purchase/grn-matching`
4. **Principals list + detail ledger** — `/purchase/principals`, `/purchase/principals/[id]`
5. **Scheme Claims** — `/purchase/claims`
6. **Supplier Scorecard** — `/purchase/suppliers`

---

## Layout & UI components

- Dashboard shell: sidebar, topbar, pulse strip
- Shared UI: badge, button, card, data-table, modal
- Global styles updated for panel look

---

## Background jobs

- `src/jobs/worker.ts` + `src/lib/jobs/queue.ts`
- Optional Redis (`REDIS_URL`) for PO notify + claim PDF style work (not blocking API routes)

---

## Auth (dev)

Headers (or bypass in development):

```
x-tenant-id: tenant_demo
x-user-id: user_demo
x-role: PURCHASE_MGR
```

Production path noted in README: replace `src/lib/auth.ts` with Supabase JWT verification.

---

## How to run

```bash
cp .env.example .env
# set DATABASE_URL

npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open http://localhost:3000 → redirects to Price List.

---

## Files touched (high level)

~49 files in commit `995d792` (~10k lines added), including schema, seed, 6 purchase screens, 9 API route groups, layout/UI components, purchase domain libs, jobs, and README/API contracts.
