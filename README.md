# DistributeOS — Purchase & Principal Management Panel

Student build for **Module 10 · Layer 3 Mockup M07**. Rebuilds the HTML mockup as a Next.js 15 App Router panel with Prisma + PostgreSQL APIs.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 15, TypeScript, Tailwind, shadcn-style UI |
| Backend | Prisma 5 + PostgreSQL, App Router API routes |
| Auth | Header-based JWT stand-in (`x-tenant-id`, `x-role`) / bypass in dev |
| Jobs | BullMQ (optional `REDIS_URL`) for PO notify + claim PDF |

## Golden Rules

1. **tenantId** on every query  
2. All PKR amounts as **integer paisa** (never float)  
3. **Soft-delete** only (`isDeleted` + `deletedAt`)  
4. Slow work (PO send, claim PDF, price expiry) via **BullMQ**, not awaited in the route

## Screens (build order)

1. `/purchase/pricelist` — Price List Management  
2. `/purchase/orders` — Purchase Order Management  
3. `/purchase/grn-matching` — GRN 3-way match  
4. `/purchase/principals/[id]` — Principal ledger  
5. `/purchase/claims` — Scheme claims  
6. `/purchase/suppliers` — Supplier scorecard  

## Setup

```bash
cp .env.example .env
# set DATABASE_URL to your Supabase/Postgres connection

npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to Price List).

Reference mockup (copied to public): `/distributeos-purchase-principal-panel-v1.html`

## API Contracts

| Method | Endpoint | Roles |
|--------|----------|-------|
| POST | `/api/purchase/pricelist` | PURCHASE_MGR |
| GET | `/api/purchase/pricelist/active?skuId&principalId` | PURCHASE_MGR+ |
| POST/GET | `/api/purchase/orders` | PURCHASE_MGR |
| PATCH | `/api/purchase/orders/:id/status` | PURCHASE_MGR |
| POST/GET | `/api/purchase/grn-match` | PURCHASE_MGR, WH_MGR |
| GET | `/api/purchase/principals/:id/ledger` | FINANCE, PURCHASE_MGR |
| GET | `/api/purchase/claims/eligible` | FINANCE+ |
| POST/GET | `/api/purchase/claims` | FINANCE+ |
| GET | `/api/purchase/suppliers/scorecard?period` | PURCHASE_MGR |

All responses: `{ data, error, message }`.

## Auth (dev)

Send headers (or rely on `AUTH_BYPASS` / development defaults):

```
x-tenant-id: tenant_demo
x-user-id: user_demo
x-role: PURCHASE_MGR
```

Replace `src/lib/auth.ts` with Supabase JWT verification for production.
