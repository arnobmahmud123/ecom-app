# PreserveFlow Phase 1 Scaffold

Production-oriented Phase 1 scaffold for a multi-client property preservation work order SaaS platform.

## Included in this scaffold

- Next.js App Router application with TypeScript and Tailwind CSS
- shadcn-style component structure
- Auth.js credentials authentication scaffold
- RBAC catalog for owner, CEO, MD, accountant, coordinator, importer, processor, client-facing MCS, and contractor roles
- Prisma schema with normalized operational relations
- Initial Prisma migration SQL
- Seed script with demo users, clients, contractors, work orders, bids, QC, accounting, notifications, and audit data
- Central case-file work order detail page with sticky summary header, quick actions, tabbed sections, and activity timeline
- Service-item model with photo checklist requirements, office results, field results, line-item financials, and completion states
- Structured photo and document review grouped by service item and before/during/after stages
- Property history, client sync log, threaded messaging, work-order tasks, and invoice scaffolding
- Role-protected internal routes and contractor portal routes
- Protected API route scaffolds for clients, work orders, assignments, notifications, uploads, and audit logs
- Redis/BullMQ queue scaffolding
- S3-compatible upload presign scaffolding
- Demo-safe UI backed by shared seed/demo data

## Tech stack

- `next`
- `typescript`
- `tailwindcss`
- `next-auth`
- `postgresql`
- `prisma`
- `redis` + `bullmq`
- S3-compatible object storage

## Quick start

1. Install dependencies.

```bash
npm install
```

2. Copy environment variables.

```bash
cp .env.example .env
```

3. Choose one mode:

- Demo UI mode
  Set `DEMO_MODE="true"` and run the app without provisioning PostgreSQL first.
- Database-backed mode
  Set `DEMO_MODE="false"` and provide valid `DATABASE_URL`, `REDIS_URL`, and S3 credentials.

4. Generate Prisma client and apply migrations.

```bash
npm run db:generate
npm run db:deploy
```

5. Seed demo data.

```bash
npm run db:seed
```

6. Start the app.

```bash
npm run dev
```

## Demo credentials

All seeded/demo users use password `DemoPass123!`.

- `owner@preserveflow.demo`
- `ceo@preserveflow.demo`
- `md@preserveflow.demo`
- `accounting@preserveflow.demo`
- `coordinator@preserveflow.demo`
- `importer@preserveflow.demo`
- `processor@preserveflow.demo`
- `mcs@preserveflow.demo`
- `contractor@preserveflow.demo`

## Project structure

```text
.
├── auth.ts
├── prisma
│   ├── migrations
│   ├── schema.prisma
│   └── seed.ts
├── src
│   ├── app
│   │   ├── (platform)
│   │   │   ├── accounting
│   │   │   ├── audit-logs
│   │   │   ├── bids
│   │   │   ├── clients
│   │   │   ├── contractors
│   │   │   ├── dashboard
│   │   │   ├── notifications
│   │   │   ├── qc
│   │   │   ├── settings
│   │   │   └── work-orders
│   │   ├── api
│   │   ├── portal
│   │   ├── sign-in
│   │   └── not-found.tsx
│   ├── auth
│   ├── components
│   │   ├── layout
│   │   ├── shared
│   │   └── ui
│   ├── features
│   │   ├── assignments
│   │   ├── auth
│   │   ├── bids
│   │   ├── clients
│   │   ├── qc
│   │   ├── contractors
│   │   └── work-orders
│   ├── lib
│   ├── server
│   │   ├── demo-data.ts
│   │   ├── work-order-casefile-data.ts
│   │   └── work-orders.ts
│   └── types
└── README.md
```

## Domain model highlights

- `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `UserPermission`
- `Client`, `ClientBusinessRule`, `ClientMembership`
- `Contractor`, `ContractorCoverageArea`, `ContractorComplianceDocument`
- `ImportBatch`
- `WorkOrder`, `WorkOrderAssignment`, `WorkOrderStatusHistory`, `WorkOrderNote`
- `WorkOrderService`, `WorkOrderServicePhotoRequirement`
- `Attachment`, `Photo`, `WorkOrderDocument`
- `WorkOrderTask`
- `Bid`, `BidLineItem`
- `QCReview`
- `ClientSyncLog`
- `PropertyHistoryEvent`
- `Invoice`
- `BillingRecord`, `ContractorPayout`
- `Notification`
- `AuditLog`
- Auth.js support models: `Account`, `Session`, `VerificationToken`

## Current route coverage

Internal:

- `/dashboard`
- `/clients`
- `/clients/[id]`
- `/contractors`
- `/contractors/[id]`
- `/work-orders`
- `/work-orders/[id]`
- `/bids`
- `/qc`
- `/accounting`
- `/notifications`
- `/audit-logs`
- `/settings/users`
- `/settings/roles`

External contractor:

- `/portal`
- `/portal/work-orders`
- `/portal/photos`
- `/portal/profile`

Authentication:

- `/sign-in`

## Current API coverage

- `GET/POST /api/clients`
- `GET/POST /api/work-orders`
- `POST /api/work-orders/[id]/assignments`
- `POST /api/uploads/presign`
- `GET /api/notifications`
- `GET /api/audit-logs`
- `GET/POST /api/auth/[...nextauth]`

## Environment variables

See `.env.example` for the full list.

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_URL`
- `NEXT_PUBLIC_APP_URL`
- `REDIS_URL`
- `S3_ENDPOINT`
- `S3_REGION`
- `S3_BUCKET`
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `DEMO_MODE`

## Notes about the scaffold

- UI pages use shared demo-safe snapshots so the app can render before a full backend is provisioned.
- The work-order detail page is now the central case file with tabs for overview, instructions, services, field results, media, QC, bids/invoice, messages, property info, client sync, and history.
- Photo actions, quick actions, and mobile contractor upload affordances are scaffolded in the UI; durable mutation wiring to S3/storage workflows remains a later phase task.
- Prisma schema, migrations, seed script, auth, and API route scaffolding are in place for database-backed execution.
- Notifications are modeled for BullMQ/Redis but worker processes are not implemented in Phase 1 scaffold.
- S3 uploads currently stop at presign generation; attachment persistence workflow is scaffolded but not completed.
- Tables and forms are reusable and validation is centralized in feature schemas.

## Remaining work after Phase 1 scaffold

- Replace demo-backed page queries with full Prisma repository/query implementations across all screens
- Implement full CRUD mutations with optimistic UI, cache invalidation, and durable toasts
- Wire quick actions, task creation, service editing, photo labeling/move/delete, and client-sync resubmit actions to durable APIs
- Build importer pipelines for CSV/API/email ingestion and background workers
- Add full client-specific rule engine execution during assignment, bid review, QC, and submission
- Complete contractor submission flows for notes, attachments, photo checklists, and status transitions
- Add notification workers, templates, delivery logs, retry policies, and channel preferences
- Implement accounting exports, invoicing workflows, payout approvals, and reconciliation
- Add automated tests, Playwright coverage, API integration tests, and CI
- Add observability, rate limiting, multi-tenant hardening, and production deployment configuration
