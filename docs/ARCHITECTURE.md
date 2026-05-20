# ShasthoCare BD Architecture Plan

## A) Architecture Plan

### 1) Application Layers

- **Presentation layer (Next.js App Router)**
  - Public storefront routes under `src/app/(store)`.
  - Admin panel routes under `src/app/admin`.
  - Loading/error boundaries per route segment.
- **Domain and workflow layer**
  - FEFO inventory utilities in `src/lib/inventory`.
  - Import pipeline + dedupe + caching in `src/lib/import`.
  - Image approval flow in `src/lib/images`.
- **Data access layer**
  - Prisma client in `src/lib/prisma.ts`.
  - Prisma schema in `prisma/schema.prisma`.
  - Query composition in `src/server/queries.ts`.
- **Integration layer**
  - Route handlers in `src/app/api/**`.
  - Script entry points in `scripts/**`.

### 2) Auth + RBAC

- NextAuth Credentials provider (email or Bangladeshi phone style supported).
- Session JWT carries `role` (`admin`, `pharmacist`, `staff`, `customer`).
- Middleware protects `/admin/*` and `/account/*`.
- Guard helper enforces admin APIs (`requireAdmin`).

### 3) Core Domain Modules

- **Catalog**: categories, brands, generics, company, product metadata.
- **Storefront**: search, product details, cart, checkout UI, customer account pages.
- **Inventory**: warehouse, batches, movements ledger, reorder threshold, expiry risk.
- **Procurement**: suppliers, purchase orders, purchase items.
- **Orders**: order lifecycle + payment status.
- **Campaigns**: coupons and banners.
- **Reports**: inventory CSV and orders XLSX export.

### 4) Bangladesh-specific design choices

- Currency normalized to BDT in UI/exports.
- Medicine model includes brand/generic/company/strength/form/pack/price.
- Prescription-required badge + legal disclaimers in product detail flow.
- English + Bangla-friendly font stack (`Inter` + `Hind Siliguri`).

### 5) Import + Safety Workflow

- **Source adapter**: MedEx adapter parses explicit URLs only (no full-site blind crawl).
- **Rate limiting**: import jobs use concurrency + delay controls.
- **Caching**: `SourceCache` stores fetched payload with TTL/hash/etag fields.
- **Deduplication**: staging records auto-mark duplicates against catalog heuristics.
- **Manual review queue**: staging status lifecycle (`PENDING_REVIEW`, `DUPLICATE`, etc.).
- **Source traceability**: product stores `sourceUrl` and `lastSyncedAt`; `ProductSourceSync` keeps sync records.

### 6) Image Governance Workflow

- External URLs stored as `ImageCandidate` with license attribution status.
- Admin approval/rejection required before promoting to `ProductImage`.
- Fallback placeholder used when no approved image exists.

### 7) Operational Readiness

- Dockerized app + PostgreSQL with `docker-compose`.
- `.env.example` for baseline environment setup.
- Seed script provides realistic Bangladeshi sample records.
- Dedicated scripts for import, sync, dedupe, and report exports.

## B) Folder Structure

```txt
.
├── prisma
│   ├── schema.prisma
│   └── seed.ts
├── scripts
│   ├── import-medex.ts
│   ├── sync-medex.ts
│   ├── dedupe-products.ts
│   └── export-reports.ts
├── src
│   ├── actions
│   │   ├── cart.ts
│   │   └── image-review.ts
│   ├── app
│   │   ├── (store)
│   │   │   ├── page.tsx
│   │   │   ├── search/page.tsx
│   │   │   ├── products/[slug]/page.tsx
│   │   │   ├── categories/[slug]/page.tsx
│   │   │   ├── brands/[slug]/page.tsx
│   │   │   ├── generics/[slug]/page.tsx
│   │   │   ├── cart/page.tsx
│   │   │   ├── checkout/page.tsx
│   │   │   ├── order-confirmation/[orderNo]/page.tsx
│   │   │   └── account/**
│   │   ├── admin/**
│   │   └── api/**
│   ├── auth.ts
│   ├── components
│   │   ├── ui/**
│   │   ├── layout/**
│   │   ├── store/**
│   │   └── admin/**
│   ├── lib
│   │   ├── auth/**
│   │   ├── inventory/**
│   │   ├── import/**
│   │   ├── images/**
│   │   ├── reports/**
│   │   ├── validators/**
│   │   ├── prisma.ts
│   │   └── utils.ts
│   ├── server
│   │   └── queries.ts
│   └── types
│       └── next-auth.d.ts
├── docs
│   └── ARCHITECTURE.md
├── Dockerfile
├── docker-compose.yml
└── README.md
```
