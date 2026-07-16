# DistributeOS — Purchase & Principal Management

Multi-tenant purchase operations panel for distributor workflows: price lists, purchase orders, GRN three-way matching, principal ledgers, scheme claims, and supplier scorecards.

Built with **Next.js 15** (App Router), **Prisma**, and **PostgreSQL**. Reference UI: [`/distributeos-purchase-principal-panel-v1.html`](./public/distributeos-purchase-principal-panel-v1.html).

---

## Features

| Module | Route | Description |
|--------|-------|-------------|
| Price List Management | `/purchase/pricelist` | Create and manage principal price lists by tier and validity |
| Purchase Orders | `/purchase/orders` | Draft, send, and track PO lifecycle |
| GRN Matching | `/purchase/grn-matching` | Three-way match of PO, GRN, and invoice |
| Principal Ledger | `/purchase/principals/[id]` | Invoices, payments, credit notes, and claim settlements |
| Scheme Claims | `/purchase/claims` | Eligible lines and claim submission workflow |
| Supplier Scorecard | `/purchase/suppliers` | Period-based supplier performance metrics |

---

## Architecture

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS |
| API | Next.js App Router route handlers |
| Data | Prisma 5, PostgreSQL (Supabase-compatible) |
| Auth | Request headers (`x-tenant-id`, `x-role`); optional bypass in development |
| Jobs | BullMQ + Redis (optional) for PO notifications and claim PDF generation |

### Design constraints

1. **Tenant isolation** — every query is scoped by `tenantId`
2. **Monetary precision** — all PKR amounts stored as integer **paisa** (no floating-point currency)
3. **Soft deletes** — records use `isDeleted` / `deletedAt`; hard deletes are not used
4. **Async work** — long-running tasks (PO send, claim PDF, price expiry) are enqueued via BullMQ and never awaited inside request handlers

---

## Getting started

### Prerequisites

- Node.js 20+
- PostgreSQL database (local or Supabase)
- Redis (optional; required only for background jobs)

### Installation

```bash
cp .env.example .env
# Set DATABASE_URL to your PostgreSQL connection string

npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Application: [http://localhost:3000](http://localhost:3000) (redirects to Price List).

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_BYPASS` | No | When `true`, uses demo tenant/role defaults in development |
| `REDIS_URL` | No | Redis URL for BullMQ workers |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project URL (production auth) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Supabase anon key (production auth) |

See [`.env.example`](./.env.example) for the full template.

### npm scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |

---

## Authentication

In development, identity is supplied via headers (or `AUTH_BYPASS`):

```http
x-tenant-id: tenant_demo
x-user-id: user_demo
x-role: PURCHASE_MGR
```

Supported roles include `PURCHASE_MGR`, `WH_MGR`, and `FINANCE`. Endpoint-level access is enforced in route handlers.

For production, replace the stand-in in `src/lib/auth.ts` with Supabase JWT verification (or your identity provider).

---

## API reference

All endpoints return a uniform envelope:

```json
{ "data": {}, "error": null, "message": "ok" }
```

| Method | Endpoint | Roles |
|--------|----------|-------|
| `POST` | `/api/purchase/pricelist` | `PURCHASE_MGR` |
| `GET` | `/api/purchase/pricelist/active?skuId=&principalId=` | `PURCHASE_MGR`+ |
| `POST` / `GET` | `/api/purchase/orders` | `PURCHASE_MGR` |
| `PATCH` | `/api/purchase/orders/:id/status` | `PURCHASE_MGR` |
| `POST` / `GET` | `/api/purchase/grn-match` | `PURCHASE_MGR`, `WH_MGR` |
| `GET` | `/api/purchase/principals` | `PURCHASE_MGR`+ |
| `GET` | `/api/purchase/principals/:id/ledger` | `FINANCE`, `PURCHASE_MGR` |
| `GET` | `/api/purchase/claims/eligible` | `FINANCE`+ |
| `POST` / `GET` | `/api/purchase/claims` | `FINANCE`+ |
| `GET` | `/api/purchase/suppliers/scorecard?period=` | `PURCHASE_MGR` |

---

## Project structure

```
src/
├── app/
│   ├── (dashboard)/purchase/   # Feature screens
│   └── api/purchase/           # REST handlers
├── components/
│   ├── layout/                 # Sidebar, topbar, pulse strip
│   └── ui/                     # Shared UI primitives
├── lib/
│   ├── purchase/               # Domain logic (price, match, claims, lifecycle)
│   ├── auth.ts                 # Tenant / role resolution
│   ├── money.ts                # Paisa helpers
│   └── prisma.ts               # Prisma client
└── jobs/                       # BullMQ worker entry
prisma/
├── schema.prisma
└── seed.ts
```

---

## License

Private — ScaleUP / DistributeOS coursework and internal use.
