# ShasthoCare BD ePharma (Next.js 15)

Production-ready, Bangladesh-focused ePharma web app scaffold with storefront, admin operations, inventory management, import pipeline, and review-first media workflow.

## Tech Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + reusable shadcn-style component patterns
- Prisma + PostgreSQL
- NextAuth (Credentials, role-based)
- Zod validation
- Recharts (dashboard charts)
- CSV/XLSX export utilities

## Delivered Scope

### A) Architecture Plan

- Architecture and system plan is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### B) Folder Structure

- Project structure is documented in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### C) Prisma Schema

- Full schema in [`prisma/schema.prisma`](prisma/schema.prisma), including:
  - Auth and users with roles (`ADMIN`, `PHARMACIST`, `STAFF`, `CUSTOMER`)
  - Catalog entities (`Product`, `Category`, `Brand`, `Generic`, `Company`)
  - Inventory entities (`Warehouse`, `InventoryBatch`, `InventoryMovement`, `StockAuditLog`)
  - Procurement (`Supplier`, `PurchaseOrder`, `PurchaseItem`)
  - Orders/commerce (`Order`, `OrderItem`, `Cart`, `Wishlist`, `Coupon`, `Banner`)
  - Import pipeline (`ImportJob`, `ImportStagingRecord`, `SourceCache`, `ProductSourceSync`)
  - Image approval workflow (`ImageCandidate`, `ProductImage`)
  - Customer reviews (`ProductReview`, `ProductReviewVote`)
  - Generic audit logging (`AuditLog`)

### D) Seed Data

- Seed script: [`prisma/seed.ts`](prisma/seed.ts)
- Includes 20+ realistic Bangladesh-oriented medicine/wellness products with:
  - SKU, barcode, batch, expiry, purchase/sale/MRP
  - OTC + prescription entries
  - Suppliers, purchase orders, inventory ledger rows
  - FEFO-style sample stock deduction via seeded order
  - Admin/pharmacist/staff/customer demo users

### E) Main UI Pages (Public Storefront)

Implemented under `src/app/(store)`:

- Home page with hero, category grid, featured medicines, offers, brands
- Search page by multi-field product metadata
- Product details with:
  - brand/generic/company/strength/form/pack
  - Rx badge, stock status, legal disclaimers
  - customer review summary, rating distribution, review submission, helpful voting
  - related products
- Category/Brand/Generic listing pages
- Cart and checkout UIs
- Order confirmation
- Customer account pages:
  - orders
  - addresses
  - wishlist

### F) Admin Inventory Pages

Implemented under `src/app/admin`:

- Dashboard (sales/orders/low stock/expiry/top entities)
- Product CRUD listing
- Category CRUD listing
- Brand CRUD listing
- Generic CRUD listing
- Company CRUD listing
- Supplier CRUD listing
- Purchase management page
- Batch/expiry tracking page
- Stock in/out ledger page
- Reorder + expiry alerts page
- Order management page
- Customer management page
- Coupon/discount page
- Banner/content page
- Reports page for CSV/XLSX exports
- Import queue page
- Image review page

### G) MedEx Import Adapter Scaffold

Implemented under `src/lib/import` + `scripts/`:

- Source adapter: [`src/lib/import/adapters/medex.ts`](src/lib/import/adapters/medex.ts)
- Reference import adapters:
  - [`src/lib/import/adapters/openfda.ts`](src/lib/import/adapters/openfda.ts)
  - [`src/lib/import/adapters/dailymed.ts`](src/lib/import/adapters/dailymed.ts)
  - [`src/lib/import/adapters/rxnorm.ts`](src/lib/import/adapters/rxnorm.ts)
  - [`src/lib/import/adapters/bangladesh-manufacturers.ts`](src/lib/import/adapters/bangladesh-manufacturers.ts)
- Legacy MedEx fetch pipeline: [`src/lib/import/pipeline.ts`](src/lib/import/pipeline.ts)
- Phased catalog import workflow: [`src/lib/catalog/import-workflow.ts`](src/lib/catalog/import-workflow.ts)
- Caching layer: [`src/lib/import/cache.ts`](src/lib/import/cache.ts)
- Deduplication helper: [`src/lib/import/dedupe.ts`](src/lib/import/dedupe.ts)
- Scripts:
  - `npm run import:medex -- --urls="<url1,url2>"`
  - `npm run import:medex:bulk -- --limit=1000`
  - `npm run import:reference:bulk -- --limit=1000 --approve-all --publish-approved`
  - `npm run import:bangladesh:bulk -- --limit=1000 --sources=square,incepta,renata,beximco,aci --approve-all --publish-approved`
  - `npm run import:bangladesh:post -- --sources=renata,beximco,aci`
  - `npm run catalog:review-job -- --jobId=<medicineImportJobId> --action=APPROVE`
  - `npm run catalog:publish-job -- --jobId=<medicineImportJobId>`
  - `npm run review:queue:indications`
  - `npm run activate:bangladesh -- --sources=renata,beximco,aci`
  - `npm run cleanup:bangladesh`
  - `npm run sync:medex`
  - `npm run dedupe:products`
  - `npm run images:external-urls`

Safety behavior:

- Supports explicit URL imports and controlled alphabet-paginated discovery.
- Uses request delays and concurrency limits for polite crawling.
- Stages results into manual review queue.
- Stores source URL + last sync metadata.
- Submits unverified external image URLs to review queue; official manufacturer-hosted images can be linked directly for catalog use.
- Supports official reference medicine import from openFDA, with DailyMed and RxNorm source links stored per product.
- Supports Bangladesh manufacturer catalog import from Square, Incepta, ACME, Eskayef, Drug International, Renata, Beximco, and ACI with linked official product images.
- Builds a targeted admin review queue for products still missing verified indications.
- Activates imported Bangladesh products with demo-local BDT pricing, warehouse stock, opening batches, and stock ledger entries.

### H) Phased Catalog Backend

Implemented under `src/lib/catalog`, `src/server/catalog-queries.ts`, and new admin APIs/pages:

- Raw queue and retry layer:
  - `MedicineImportJob`
  - `MedicineImportRawRecord`
  - `MedicineImportLog`
- Staging and review:
  - `MedicineImportStagingRecord`
  - `MedicineFieldSource`
  - admin page: `/admin/catalog-review`
  - admin APIs:
    - `POST/PATCH /api/admin/catalog/imports`
    - `PATCH /api/admin/catalog/review`
- Published catalog:
  - `MedicineManufacturer`
  - `MedicineGeneric`
  - `MedicineBrand`
  - `MedicineCatalog`
  - `MedicinePrice`
  - `MedicineInventory`
  - `MedicineImage`
  - `MedicinePublishLog`
- Prescription workflow:
  - `PrescriptionSubmission`
  - `PrescriptionSubmissionItem`
  - admin page: `/admin/prescriptions`
  - admin API: `PATCH /api/admin/prescriptions/:id`
  - checkout blocks Rx medicines until an approved submission covers the current Rx cart items
- Public catalog API:
  - `GET /api/catalog/search`

Workflow:

1. Queue URLs into raw import records
2. Process batches into staging
3. Review, approve, reject, or merge in `/admin/catalog-review`
4. Publish approved rows into `MedicineCatalog`
5. Roll back a publish batch by import job ID if needed

### I) Image Approval Workflow

Implemented with explicit rights-aware flow:

- Candidate table stores external URLs + attribution/license metadata.
- Admin review approves/rejects candidate URLs.
- Approved candidates become active product images.
- Unapproved products fallback to placeholder image.

### J) README

This document is the primary setup and operations guide.

## Bangladesh-Specific Features Included

- BDT currency formatting across UI and exports
- Bangladesh pharmacy-style medicine data model
- Prescription-required badges and legal notices
- Phone/login fields friendly to `+880` format
- Sample medicine/product seed data focused on local context
- Verified Bangladesh source registry for official manufacturers, MedEx, and e-pharmacy sources:
  - [`docs/bangladesh-source-registry.md`](docs/bangladesh-source-registry.md)
  - admin visibility: `/admin/imports`
  - storefront browse view: `/medicines`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment file:

```bash
cp .env.example .env
```

3. Start PostgreSQL (local or Docker):

```bash
docker compose up -d db
```

4. Push schema and generate client:

```bash
npm run db:push
npm run db:generate
```

5. Seed data:

```bash
npm run db:seed
```

6. Run app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Demo Credentials

Seeded users:

- `admin@epharma.bd` / `Admin@123`
- `pharmacist@epharma.bd` / `Admin@123`
- `staff@epharma.bd` / `Admin@123`
- `customer@epharma.bd` / `Customer@123`

## API and Admin Operations

Admin route handlers are under `src/app/api/admin/**` and enforce role checks + Zod validation.

Examples:

- `GET/POST /api/admin/products`
- `PATCH/DELETE /api/admin/products/:id`
- `GET/POST /api/admin/categories`
- `GET/POST/PATCH /api/admin/catalog/imports`
- `PATCH /api/admin/catalog/review`
- `PATCH /api/admin/prescriptions/:id`
- `GET/PATCH /api/admin/orders`
- `GET /api/admin/reports?type=inventory&format=csv`
- `GET /api/admin/reports?type=orders&format=xlsx`

## Phased Catalog Commands

Queue and process a staged import:

```bash
curl -X POST http://localhost:3000/api/admin/catalog/imports \
  -H 'Content-Type: application/json' \
  -d '{
    "source":"MEDEX",
    "urls":["https://medex.com.bd/brands/123/example"],
    "processNow":true,
    "batchSize":25,
    "maxAttempts":3,
    "maxConcurrency":2,
    "delayMs":600
  }'
```

Query the published phased catalog:

```bash
curl 'http://localhost:3000/api/catalog/search?q=napa'
```

## Import + Sync + Dedupe Scripts

```bash
npm run import:medex -- --urls="https://medex.com.bd/brands/example"
npm run import:medex:bulk -- --limit=1000 --delay=1200 --discover-delay=700
npm run import:reference:bulk -- --limit=1000 --delayMs=150 --approve-all --publish-approved
npm run import:bangladesh:bulk -- --limit=1000 --sources=square,incepta,renata,beximco,aci --batchSize=3 --delayMs=300
npm run import:bangladesh:post -- --sources=renata,beximco,aci --limit=1000 --batchSize=3 --delayMs=300
npm run catalog:review-job -- --jobId=<medicineImportJobId> --action=APPROVE
npm run catalog:publish-job -- --jobId=<medicineImportJobId>
npm run review:queue:indications
npm run activate:bangladesh -- --sources=renata,beximco,aci
npm run cleanup:bangladesh
# optional resume from saved URL snapshot:
npm run import:medex:bulk -- --urls-file=docs/medex-discovery-latest.json --limit=1000
npm run sync:medex
npm run dedupe:products
npm run images:external-urls
```

`import:medex`, `import:medex:bulk`, `import:reference:bulk`, and `import:bangladesh:bulk` now enqueue raw records into the phased catalog workflow and land in `MedicineImportRawRecord` -> `MedicineImportStagingRecord` -> manual review/publish, instead of creating `Product` rows directly.

If MedEx responds with CAPTCHA challenge pages, verify in a browser and provide cookie for retry:

```bash
MEDEX_COOKIE="cookie1=value1; cookie2=value2" npm run import:medex:bulk -- --urls-file=docs/medex-discovery-latest.json --limit=1000
```

## Copyright-Free Product Images

Use Wikimedia Commons (copyright-free / CC licensed) image sync:

```bash
npm run images:copyrightfree
```

This command:

- downloads source images from internet,
- assigns a primary image to every product,
- stores attribution metadata in `public/product-images/attributions.json`,
- records review-ready source entries in `ImageCandidate`.

## Report Exports (CLI)

```bash
npm run report:stock
```

Generated files go to `exports/`:

- `inventory-report.csv`
- `orders-report.xlsx`

## Docker

Run full stack:

```bash
docker compose up --build
```

- App: [http://localhost:3000](http://localhost:3000)
- PostgreSQL: `localhost:5432`

## Important Compliance Note

This scaffold intentionally avoids fake live integrations.

- MedEx ingestion is review-based and URL-scoped.
- Image workflow requires admin approval and license context.
- Where copyright or licensing is uncertain, assets remain in pending queue.
